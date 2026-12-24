// (AF-econ, W6) Ancient Forest: the item table, exactly-once grants, mining and what kills pay. Node only:
//   node tests/_forest-econ.js
// The economy's own files (30i, 30i2, 30i3) on 30a + 30b + 30k3, with a stand-in for the engine's stage API (the pet, the stage
// clock, the effects) and, where a test needs floors, for the world. What it proves is the rules of the brief's "Harvest" and
// "Monster parts": range, facing, the three strikes, every cancel, the atomic last blow, timers on the forest clock, the
// packed bag and the inbox, duplicate taps, a save in the middle, late ticks, a clock set back, once-only kill and boss pay.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const J = v => JSON.stringify(v), clone = v => JSON.parse(JSON.stringify(v));
const SRC = ['30a-forest-data.js', '30b-forest-core.js', '30k3-forest-save.js', '30i-forest-items.js', '30i2-forest-harvest.js', '30i3-forest-exchange.js', '30i5-forest-exchange-ui.js'].map(rd).join('\n');
function boot(o) {
  o = o || {};
  const C = { console, writes: 0 }; vm.createContext(C);
  vm.runInContext('var st = null; function saveLocalNow() { writes++; } var Store = { touch() {} };\n' + SRC + '\n;this.AF = AF; this.AF_ECON = AF_ECON; this.setSt = s => { st = s; }; this.getSt = () => st;', C);
  const AF = C.AF, E = C.AF_ECON; let wall = 1.7e12, perf = 1000;
  AF.clock.src({ wall: () => wall, perf: () => perf });
  const st = { stage: 1, coins: 300, crystals: 77, fusionStones: 0, gems: {}, wmats: {}, af: AF.save.fresh() }; C.setSt(st); AF.clock.now();
  const log = [], ev = [];
  const me = { x: 0, y: 0, ax: 1, ay: 0, face: 1, hurtT: 9, dodge: null, dead: false, z: 0, fl: 0, ride: null, jump: null, leap: null, dash: null, zm: 0 }, g = { t: 0, over: false };
  const X = { me, g, text: (x, y, s) => log.push(String(s)), sparks: () => { X.nSparks++; }, nSparks: 0, ring() {}, shake() {}, banner: (a, b) => log.push(a + ' ' + b), drop: (k) => { X.drops.push(k); }, drops: [], gainXP: v => { X.xp += v; }, xp: 0, sfx: { chime: f => X.chimes.push(f), pop() {}, wrong() {}, sparkle() {}, fanfare() {} }, chimes: [],
    sx: x => x, sy: y => y, Tz: () => 40, W: () => 400, H: () => 800, toWorld: (x, y) => [x, y], party: () => [{ p: {} }], partyCur: () => 0 };
  /* a stand-in world where a test wants floors: a body's height is its zm (metres), its floor its fl */
  const world = o.world ? { place: (b, x, y, z) => { b.x = x; b.y = y; b.zm = z; b.fl = b.fl | 0; return b; }, zOf: b => b.zm || 0 } : null;
  for (const k of ['af:mine:start', 'af:mine:hit', 'af:mine:done', 'af:mine:cancel', 'af:site:ready', 'af:grant']) AF.on(k, e => ev.push([k.slice(3), e]));
  AF.scope.open();
  /* the neighbours a test wants are registered as modules of their own, so AF.make hands them to the economy as the stage would */
  if (world) AF.mod('world', () => world); if (o.pop) AF.mod('pop', () => o.pop); if (o.map) AF.mod('map', () => o.map);
  require('./_forest-stage-names').strict(X, ['nSparks', 'drops', 'xp', 'chimes']); const made = AF.make(X), econ = made.economy;
  const T = { C, AF, E, st: () => C.getSt(), me, g, X, log, ev, econ, made,
    tick(dt) { const steps = Math.max(1, Math.round(dt / (1 / 60))); for (let i = 0; i < steps; i++) { g.t += dt / steps; perf += dt / steps * 1000; wall += dt / steps * 1000; me.hurtT += dt / steps; econ.update(dt / steps); } },
    wait(s) { perf += s * 1000; wall += s * 1000; AF.clock.now(); }, wallBack(ms) { wall -= ms; }, wallFwd(ms) { wall += ms; },
    at(ix, dx, dy) { const s = AF.sites()[ix]; me.x = s.x + (dx == null ? -0.8 : dx); me.y = s.y + (dy || 0); const d = Math.hypot(s.x - me.x, s.y - me.y) || 1; me.ax = (s.x - me.x) / d; me.ay = (s.y - me.y) / d; me.zm = s.z; return s; },
    names: k => ev.filter(e => e[0] === k).length, inv: () => C.getSt().af.eco.inv, eco: () => C.getSt().af.eco };
  return T;
}
const SLICE = [1, 4, 5];

/* ---- the item table ---- */
{ const T = boot(), E = T.E, D = T.AF.D, I = E.ITEMS;
  ok(D.elements.every((el, i) => I['af_gem_' + el] && I['af_gem_' + el].name === D.gems[i] && I['af_gem2_' + el].name === 'Flawless ' + D.gems[i]), 'the eight element gems by the brief\'s names, in two grades');
  ok(['Aquamarine', 'Frost Opal', 'Moss Agate', 'Pyrope', 'Peridot', 'Heliodor', 'Rose Quartz', 'Night Amethyst'].join() === D.elements.map(el => I['af_gem_' + el].name).join(), 'Water / Aquamarine … Dark / Night Amethyst');
  ok(new Set(D.elements.map(el => J(E.FACET[el]))).size === 8, 'eight distinct facet shapes');
  ok(I.af_gem_thunder.c === '#FFD23F' && I.af_gem_light.c === '#FF9BD2', 'Thunder is gold, Light is pink');
  ok(E.ofKind('part').map(id => I[id].name).join() === 'Antler chip,Sail plume,Basalt plate,Corkhide,Coil tendon,Petal veil,Ember pin', 'the seven named parts: ' + E.ofKind('part').map(id => I[id].name).join());
  ok(E.ofKind('trophy').map(id => I[id].name).join() === 'Heartwood plate,Crown shard,Hush bell,Rose lens,Storm prong,Sickle vane,Tide pearl', 'the seven named trophies');
  ok(E.ofKind('ref').length === 7 && I.af_fibre && I.af_stone && I.af_cat && I.af_cat2 && I.af_polish && I.af_resin, 'refined parts, fibre, the universal stone, the two catalysts, polish, resin');
  ok(E.ORDER.every(id => /^af_[a-z0-9_]+$/.test(id)) && !E.ORDER.some(id => /crystal/i.test(id + I[id].name)), 'every id is the forest\'s own (af_*); none is a crystal');
  ok(E.refChoices(0).map(id => I[id].slot).every(s => s === 'weapon') && E.refChoices(0).length === 3 && E.refChoices(2).length === 2 && E.refChoices(1).length === 2, 'a kill\'s refined choice is among its own slot\'s (weapon 3, armour 2, headgear 2)');
  /* yields, as the brief words them */
  const S = T.AF.sites(), nrm = S.find(s => !s.rich), rich = S.find(s => s.rich);
  ok(J(E.oreYield(nrm, 1)) === J([['af_gem_' + nrm.el, 2], ['af_stone', 1]]) && J(E.oreYield(nrm, 3)) === J([['af_gem_' + nrm.el, 2], ['af_stone', 1], ['af_cat', 1]]) && J(E.oreYield(nrm, 6)).includes('af_cat') && !J(E.oreYield(nrm, 4)).includes('af_cat'), 'an ordinary seam: 2 gems of its element, a stone; every third a catalyst');
  ok(J(E.oreYield(rich, 3)) === J([['af_gem2_' + rich.el, 4], ['af_stone', 1], ['af_cat2', 1]]), 'a rich seam: 4, the stone, a high-grade catalyst');
  ok(S.length === 144 && S.filter(s => s.rich).length === 24 && E.Y.oreS === 180 && E.Y.richS === 360 && E.Y.gatherS === 90 && J(E.Y.hits) === '[0.2,0.55,0.95]' && E.Y.reachM === 2.25, '144 seams (24 rich); 180 s, 360 s, 90 s; strikes at 0.20, 0.55, 0.95 s; 2.25 m');
  ok(J(E.killYield(2, false)) === J([['af_part_lockclaw', 1], ['af_fibre', 1]]) && J(E.killYield(2, true)) === J([['af_part_lockclaw', 2], ['af_fibre', 1]]) && J(E.bossYield(6)) === J([['af_trophy_nacrecoil', 1], ['af_cat', 3]]), 'a kill: the part and a fibre (a second part); a boss: its trophy and 3 catalysts'); }

/* ---- grants: once, whole, never the paid currency ---- */
{ const T = boot(), E = T.E, st = T.st();
  ok(E.grant('t.1', [['af_stone', 2], ['af_cat', 1]]).ok && T.inv().af_stone === 2 && T.inv().af_cat === 1, 'a grant lands');
  const r = E.grant('t.1', [['af_stone', 2]]); ok(!r.ok && r.dup && T.inv().af_stone === 2, 'the same id again: refused, nothing added');
  ok(!E.grant('t.2', [['cur:crystals', 5]]).ok && !E.grant('t.3', [['af_stone', 1], ['cur:crystals', 1]]).ok && !E.grant('t.4', [['cur:coins', 5]]).ok && st.crystals === 77 && st.coins === 300, 'crystals (and coins) can never be granted: refused whole');
  ok(!E.grant('t.5', [['af_nothing', 1]]).ok && !E.grant('t.6', [['af_stone', -1]]).ok && !E.grant('t.7', [['af_stone', 1.5]]).ok && !E.grant('t.8', 'x').ok, 'unknown items, negative and fractional counts: refused');
  ok(E.grant('t.9', [['gem:quartz', 1], ['wmat:iron', 3], ['cur:fusionStones', 1]]).ok && st.gems.quartz === 1 && st.wmats.iron === 3 && st.fusionStones === 1, 'the game\'s own stores are written by name (the exchange\'s outputs)');
  ok(!E.spend('s.1', [['af_stone', 3]]).ok && T.inv().af_stone === 2 && E.spend('s.2', [['af_stone', 2], ['af_cat', 1]]).ok && !T.inv().af_stone && !T.inv().af_cat, 'spending is all or nothing');
  ok(!E.spend('s.3', [['cur:crystals', 1]]).ok && st.crystals === 77, 'crystals are never spent here either');
  ok(T.C.writes === 0 && T.AF.tx.waiting, 'grants in one frame wait for one write'); T.AF.tx.flush(); ok(T.C.writes === 1, 'one write for them all'); }

/* ---- mining: the whole rule ---- */
{ const T = boot(), E = T.E, AF = T.AF, ec = T.econ, ix = AF.sites().findIndex(s => s.d === 1 && !s.rich), s = AF.sites()[ix], R = AF.m(2.25);
  ok(R === 1.125, '2.25 m is 1.125 tiles');
  T.at(ix, -(R - 0.005), 0); ok(ec.canMine(ix), 'at 2.24 m, facing it: can mine');
  T.at(ix, -(R + 0.01), 0); ok(!ec.canMine(ix) && ec.why(ix) === 'far' && !ec.mine(ix), 'at 2.27 m: too far');
  T.at(ix, -0.8, 0); T.me.ax = -1; T.me.ay = 0; ok(ec.why(ix) === 'face' && !ec.mine(ix), 'facing away: no');
  T.me.ax = 0.5; T.me.ay = 0.86; ok(ec.canMine(ix), 'facing within the cone: yes');
  T.at(ix); T.me.dodge = { t: 0 }; ok(ec.why(ix) === 'state', 'not while dodging'); T.me.dodge = null; T.me.z = 0.5; ok(!ec.canMine(ix), 'not in the air'); T.me.z = 0; T.me.dead = true; ok(!ec.canMine(ix), 'not when down'); T.me.dead = false;
  /* the three strikes at their times */
  const before = J(T.st().af.eco);
  ok(ec.mine(ix) && T.names('mine:start') === 1, 'Mine: it begins');
  ok(!ec.mine(ix), 'a second tap while mining: nothing');
  T.tick(0.19); ok(T.names('mine:hit') === 0, 'no strike before 0.20 s');
  T.tick(0.02); ok(T.names('mine:hit') === 1 && T.X.nSparks >= 1, 'the first strike at 0.20 s, with chips');
  T.tick(0.33); ok(T.names('mine:hit') === 1, 'none at 0.54 s'); T.tick(0.02); ok(T.names('mine:hit') === 2, 'the second at 0.55 s');
  T.tick(0.37); ok(T.names('mine:hit') === 2 && J(T.st().af.eco) === before, 'at 0.93 s nothing has been taken or given yet');
  T.tick(0.03); ok(T.names('mine:hit') === 3 && T.names('mine:done') === 1 && !ec.mining(), 'the third at 0.95 s ends it');
  const e = T.eco(); ok(e.inv['af_gem_' + s.el] === 2 && e.inv.af_stone === 1 && !e.inv.af_cat && e.ore === 1 && e.gen[ix] === 1, 'the payload: 2 ' + s.el + ' gems, 1 stone; counted once');
  ok(e.due[ix] === AF.clock.now() + 180000 || Math.abs(e.due[ix] - AF.clock.now() - 180000) < 20, 'its timer: 180 s on the forest clock');
  ok(T.X.chimes.includes(131), 'a deep chime as it goes hollow');
  ok(!ec.site(ix).ready && ec.site(ix).dueAt === e.due[ix] && ec.why(ix) === 'spent', 'the seam is spent');
  const c0 = T.X.chimes.length; ok(!ec.mine(ix) && T.X.chimes.length === c0 + 1 && T.X.chimes[c0] === 98 && T.log.some(t => /^Spent/.test(t)), 'pressing Mine on a spent seam: a deep chime and its time, nothing else');
  ok(J(T.ev.find(q => q[0] === 'mine:done')[1].list) === J(E.oreYield(s, 1)) && T.ev.find(q => q[0] === 'mine:done')[1].tx === 'm.' + ix + '.0', 'af:mine:done says what and under which id');
  /* back after 180 s, not before */
  T.wait(179); ec.slow(0.2); ok(!E.siteReady(ix) && T.names('site:ready') === 0, 'not back at 179 s');
  T.wait(1.1); ec.slow(0.2); ok(E.siteReady(ix) && T.names('site:ready') === 1 && T.eco().due[ix] === undefined, 'back at 180 s: af:site:ready, once');
  ec.slow(0.2); ok(T.names('site:ready') === 1, 'and not announced again'); }

/* ---- every cancel costs nothing ---- */
for (const [why, act, at] of [['dodge', T => { T.me.dodge = { t: 0 }; }, 0.6], ['reach', T => { T.me.x -= 0.5; }, 0.6], ['down', T => { T.me.dead = true; }, 0.9], ['air', T => { T.me.jump = { kind: 'hop' }; }, 0.3], ['dodge', T => { T.me.dodge = { t: 0 }; }, 0.94]]) {
  const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 5 && !s.rich); T.at(ix); const before = J(T.st().af.eco);
  ec.mine(ix); T.tick(at); act(T); T.tick(0.02);
  ok(!ec.mining() && T.names('mine:cancel') === 1 && T.ev.find(q => q[0] === 'mine:cancel')[1].why === why, why + ' at ' + at + ' s cancels: ' + J(T.ev.filter(q => q[0] === 'mine:cancel').map(q => q[1].why)));
  T.tick(1.2); ok(J(T.st().af.eco) === before && T.names('mine:done') === 0 && T.E.siteReady(ix), '… at no cost: nothing granted, the seam live, no timer');
  T.me.dodge = null; T.me.dead = false; T.me.jump = null; T.at(ix); ok(ec.mine(ix), '… and it can be mined again at once'); }
{ /* a blow that lands BEFORE mining began is not a cancel; one during it is */
  const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 4 && !s.rich); T.at(ix); T.me.hurtT = 0.05; ec.mine(ix); T.tick(1.0); ok(T.names('mine:done') === 1, 'hurt a moment before starting: the mining goes through'); }
{ /* (P2) a blow that lands during the work puts the next strike off and does not end it; however many land, it is done within 1.4 s more, and pays once */
  const base = (() => { const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 4 && !s.rich); T.at(ix); ec.mine(ix); let n = 0; while (!T.names('mine:done') && n++ < 600) T.tick(1 / 60); return n / 60; })();
  for (const [every, most] of [[99, 0.4], [0.25, 1.45]]) { const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 4 && !s.rich); T.at(ix); ec.mine(ix); T.tick(0.1); T.me.hurtT = 0; let n = 6, w = 0; while (!T.names('mine:done') && n++ < 900) { T.tick(1 / 60); w += 1 / 60; if (w >= every) { w = 0; T.me.hurtT = 0; } }
    T.tick(1); ok(T.names('mine:done') === 1 && T.names('mine:cancel') === 0 && n / 60 > base + 0.2 && n / 60 <= base + most + 0.05, (every > 9 ? 'one blow' : 'blow after blow') + ': the seam is mined all the same, once, ' + (n / 60 - base).toFixed(2) + ' s later'); } }
{ /* stepping back INSIDE reach does not cancel */
  const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 4 && !s.rich); T.at(ix, -0.5, 0); ec.mine(ix); T.tick(0.4); T.me.x -= 0.5; T.tick(0.6); ok(T.names('mine:done') === 1, 'moving inside 2.25 m keeps mining'); }

/* ---- the same surface ---- */
{ const T = boot({ world: true }), AF = T.AF, ec = T.econ, ix = AF.sites().findIndex(s => s.d === 5), s = AF.sites()[ix];
  T.at(ix); T.me.fl = 0; ok(ec.canMine(ix), 'on the seam\'s own surface: yes');
  T.me.zm = s.z + 4; ok(ec.why(ix) === 'floor', 'on a shelf 4 m over it: no'); T.me.zm = s.z; T.me.fl = 1; ok(ec.why(ix) === 'floor', 'on another floor at the same spot: no');
  T.me.fl = 0; ec.mine(ix); T.tick(0.5); T.me.zm = s.z + 4; T.tick(0.05); ok(!ec.mining() && T.ev.some(q => q[0] === 'mine:cancel' && q[1].why === 'floor'), 'carried to another surface mid-mine: cancelled'); ok(T.E.siteReady(ix), '… the seam untouched'); }

/* ---- the interact action: offered to the HUD when it is there, else the key; never Jump ---- */
{ const offers = [], T = boot({ map: { interact: { offer: o => offers.push(o) } } }), AF = T.AF, ec = T.econ, ix = AF.sites().findIndex(s => s.d === 1), s = AF.sites()[ix];
  T.at(ix); ec.update(0.016);
  ok(offers.length === 1 && offers[0].kind === 'mine' && offers[0].label === 'Mine' && offers[0].ready === true && offers[0].key === 'mine:' + ix, 'beside a seam the Mine action is offered every frame: ' + J(offers.map(o => [o.kind, o.label, o.ready])));
  ok(ec.key('act', true) === false && ec.key('jump', true) === false, 'with the HUD there the module takes no key itself; Jump is never taken');
  offers[0].go(); ok(ec.mining() && ec.mining().site === ix, 'the offer\'s go() starts the mining');
  T.me.x = s.x - 30; ec.cancelMine('test'); offers.length = 0; ec.update(0.016); ok(offers.length === 0, 'away from any seam nothing is offered'); }
{ const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 1); T.at(ix); ec.update(0.016);
  ok(ec.key('jump', true) === false && ec.key(' ', true) === false && !ec.mining(), 'Jump beside a seam does not mine');
  ok(ec.key('act', false) === false && ec.key('act', true) === true && ec.mining(), 'the interact key (G / pad X) does, on the press'); ec.cancelMine('t');
  ok(ec.tap(999, 999) === false, 'a tap elsewhere is not taken'); const s = T.AF.sites()[ix]; ok(ec.tap(s.x, s.y) === true && ec.mining(), 'a tap on the seam in reach mines (until the HUD\'s button lands)'); }

/* ---- the HUD's own button (30j2, the real file) ---- */
{ const T0 = boot(), H = (() => { const c = vm.createContext({ console }); vm.runInContext(rd('30j2-forest-hud.js') + ';this.AF_HUD = AF_HUD;', c); return c.AF_HUD; })(); void T0;
  const me2 = {}, said = [], hud = H.create({ W: () => 390, H: () => 844, me: me2, say: t => said.push(t) }), T = boot({ map: { hud: { offer: p => hud.offer(p) }, interact: { offer: o => hud.now(o) } } }), ec = T.econ;
  ec.start(); const ix = T.AF.sites().findIndex(s => s.d === 1 && !s.rich), fr = () => { ec.update(0.016); hud.tick(0.016); return hud.current(); };
  ok(J(hud.providers()) === '["mine"]', 'Mine is one registered provider');
  T.me.x = 0; T.me.y = 0; ok(fr() === null, 'nothing near: no button');
  T.at(ix); let c = fr(); ok(c && c.by === 'mine' && c.label === 'MINE' && c.icon === 'pick' && c.ready && c.at.x === T.AF.sites()[ix].x, 'beside a seam: MINE, with a mark over the ore: ' + J(c));
  T.me.ax = -T.me.ax; T.me.ay = -T.me.ay; c = fr(); ok(!c.ready && c.note === 'Face the ore' && hud.press('touch') && !ec.mining() && said.includes('Face the ore'), 'facing away: dimmed, a press is refused and says why');
  T.at(ix, -1.4, 0); c = fr(); ok(!c.ready && c.note === 'Step closer', 'just out of 2.25 m: Step closer'); 
  T.at(ix); fr(); ok(hud.press('touch') && ec.mining() && ec.mining().site === ix, 'a press mines'); ok(fr() === null || hud.current() === null, 'no button during the strikes');
  T.tick(1.0); c = fr(); ok(T.names('mine:done') === 1 && c.label === 'SPENT', 'then the seam says SPENT'); const k = T.X.chimes.length; hud.press('key'); ok(T.X.chimes[k] === 98 && !ec.mining() && T.eco().ore === 1, 'a press on it: the deep chime, nothing given');
  for (let i = 0; i < 5; i++) hud.press('key'); ok(T.eco().ore === 1, 'and again: still nothing'); ec.destroy(); ok(hud.providers().length === 0, 'the provider leaves with the module'); }

/* ---- nothing but the action mines ---- */
{ const T = boot(), ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 1); T.at(ix); const before = J(T.st().af.eco);
  T.tick(10); for (const k of ['af:boss:hit', 'af:boss:cast', 'af:break', 'af:trap:hit', 'af:trap:fire', 'af:hunt:hit']) T.AF.emit(k, { x: T.me.x, y: T.me.y, site: ix, id: 'x', dmg: 999 });
  T.tick(2); ok(J(T.st().af.eco) === before && T.names('mine:start') === 0, 'standing on a seam for 12 s through hits, breaks, traps and casts: nothing is mined (no Anima, prop or area attack can)'); }

/* ---- duplicate taps, stale callbacks, replays ---- */
{ const T = boot(), E = T.E, ec = T.econ, ix = T.AF.sites().findIndex(s => s.d === 1 && !s.rich); T.at(ix);
  for (let i = 0; i < 8; i++) ec.mine(ix); T.tick(1.0); for (let i = 0; i < 8; i++) { ec.mine(ix); ec.key('act', true); } T.tick(1.5);
  ok(T.names('mine:done') === 1 && T.inv().af_stone === 1 && T.eco().ore === 1, 'sixteen taps: one harvest');
  const r = E.harvest1(ix, null); ok(!r.ok && T.inv().af_stone === 1, 'a late callback on a spent seam: refused');
  T.wait(181); T.eco().gen[ix] = 0; const r2 = E.harvest1(ix, null); ok(!r2.ok && r2.dup && T.inv().af_stone === 1, 'a replay of a spent id (the generation wound back): refused by the id');
  T.eco().gen[ix] = 1; const r3 = E.harvest1(ix, null); ok(r3.ok && r3.tx === 'm.' + ix + '.1' && T.inv().af_stone === 2, 'the next generation is a new id'); }

/* ---- every third ordinary harvest; rich seams ---- */
{ const T = boot(), E = T.E, ec = T.econ, S = T.AF.sites().filter(s => s.d === 4), nrm = S.filter(s => !s.rich), rich = S.find(s => s.rich); const cats = [];
  for (let i = 0; i < 7; i++) { const s = nrm[i]; T.at(s.ix); ec.mine(s.ix); T.tick(1.0); cats.push(T.inv().af_cat || 0); if (i === 1) { T.at(rich.ix); ec.mine(rich.ix); T.tick(1.0); } }
  ok(J(cats) === '[0,0,1,1,1,2,2]' && T.eco().ore === 7, 'a catalyst on the third and the sixth ordinary harvest (a rich one between does not count): ' + J(cats));
  ok(T.inv()['af_gem2_' + rich.el] === 4 && T.inv().af_cat2 === 1 && Math.abs(T.eco().due[rich.ix] - T.eco().due[nrm[1].ix] - 180000) < 1100, 'the rich seam: 4 flawless ' + rich.el + ', a high-grade catalyst, back in 360 s'); }

/* ---- all 36 seams of the slice, by the survey ---- */
{ const T = boot(), E = T.E, ec = T.econ, AF = T.AF, live = AF.sites().filter(s => SLICE.includes(s.d)); let good = 0;
  ok(live.length === 36 && ec.sites().length >= 144 && AF.sites().every(s => ec.site(s.ix).live), 'all 144 seams in play (vNEXT WAY: the twelve districts), 36 of them in 01, 04 and 05');
  for (const s of live) { const b = clone(T.inv()); T.at(s.ix); ec.mine(s.ix); T.tick(1.0); const g = E.gemOf(s.el, s.rich ? 2 : 1), d = (T.inv()[g] || 0) - (b[g] || 0); if (d === (s.rich ? 4 : 2) && Math.abs(T.eco().due[s.ix] - AF.clock.now() - (s.rich ? 360000 : 180000)) < 80) good++; }
  ok(good === 36, 'each gives its own element\'s gems in its own number and sets its own timer: ' + good);
  ok(T.inv().af_stone === 36 && T.inv().af_cat === 10 && T.inv().af_cat2 === 6, '36 stones, 10 catalysts (30 ordinary harvests), 6 high-grade (6 rich): ' + J([T.inv().af_stone, T.inv().af_cat, T.inv().af_cat2]));
  const other = AF.sites().find(s => !SLICE.includes(s.d)); T.at(other.ix); ok(ec.mine(other.ix) && ec.site(other.ix).live === true, 'a seam of another district is in play too (vNEXT WAY)'); }

/* ---- the packed bag, the inbox ---- */
{ const T = boot(), E = T.E, ec = T.econ, AF = T.AF, S = AF.sites().filter(s => s.d === 1 && !s.rich), a = S[0], b = S[1];
  T.inv()['af_gem_' + a.el] = E.CAP - 1; T.at(a.ix); ec.mine(a.ix); T.tick(1.0);
  ok(T.inv()['af_gem_' + a.el] === E.CAP - 1 && !T.inv().af_stone && T.eco().inbox.length === 1 && !E.siteReady(a.ix) && T.ev.find(q => q[0] === 'mine:done')[1].queued === true, 'a bag with no room for the whole payload: all of it goes to the inbox, the seam is spent, the timer runs');
  ok(T.eco().inbox[0].l === 'af_gem_' + a.el + '*2,af_stone*1' && T.eco().inbox[0].tx === 'm.' + a.ix + '.0', 'the inbox holds the full payload under its id: ' + T.eco().inbox[0].l);
  /* inbox full as well: refused, the vein stays live */
  while (T.eco().inbox.length < E.INBOX_MAX) T.eco().inbox.push({ tx: 'fill.' + T.eco().inbox.length, l: 'af_gem_' + a.el + '*2', t: 0 });
  T.inv()['af_gem_' + b.el] = E.CAP; const before = J(T.st().af.eco);
  T.at(b.ix); ec.mine(b.ix); T.tick(1.0);
  ok(J(T.st().af.eco) === before && E.siteReady(b.ix) && T.ev.some(q => q[0] === 'mine:cancel' && q[1].why === 'full') && T.log.includes('Bag full'), 'bag and inbox both full: refused, nothing recorded, the vein left live');
  T.inv()['af_gem_' + b.el] = 0; ok(ec.mine(b.ix), '… and it can be mined as soon as there is room'); T.tick(1.0); ok(T.inv()['af_gem_' + b.el] === 2, '… then it pays');
  /* room again: the inbox comes in, each entry whole, once */
  T.eco().inbox.splice(1); T.inv()['af_gem_' + a.el] = 10; ok(E.claim() === 1 && T.inv()['af_gem_' + a.el] === 12 && T.eco().inbox.length === 0 && E.claim() === 0 && T.inv()['af_gem_' + a.el] === 12, 'with room the inbox delivers, once');
  /* the inbox survives the save */
  E.grant('q.1', [['af_fibre', E.CAP]]); const r = E.grant('q.2', [['af_fibre', 5]]); ok(r.ok && r.queued && T.AF.save.clean(clone(T.st().af)).eco.inbox.length === 1, 'the inbox is durable: it is in the save'); }

/* ---- a save in the middle of mining; a reload ---- */
{ const T = boot(), E = T.E, ec = T.econ, AF = T.AF, ix = AF.sites().findIndex(s => s.d === 5 && s.rich); T.at(ix);
  const clean0 = J(AF.save.clean(clone(T.st().af)).eco); ec.mine(ix); T.tick(0.6);
  const mid = clone(T.st()); ok(J(AF.save.clean(clone(mid.af)).eco) === clean0, 'a save taken between the second and third strike holds nothing of the mining');
  /* the reload: the saved state comes back, the module is new, the old callback is stale */
  T.C.setSt(Object.assign(mid, { af: AF.save.clean(mid.af) })); ec.destroy(); AF.clock.now();
  ok(E.siteReady(ix) && !T.st().af.eco.inv.af_stone, 'after the reload the seam is live and nothing was paid');
  T.at(ix); T.tick(1.0); ok(T.names('mine:done') === 0, 'the mining in flight died with the session (no late payout)');
  ok(ec.mine(ix), 'it can simply be mined again'); T.tick(1.0); ok(T.st().af.eco.inv.af_cat2 === 1 && T.st().af.eco.gen[ix] === 1, 'and pays once'); }
{ /* a save AFTER the last blow, reloaded twice: the timer and the bag come back, nothing is paid again */
  const T = boot(), E = T.E, ec = T.econ, AF = T.AF, ix = AF.sites().findIndex(s => s.d === 1 && !s.rich); T.at(ix); ec.mine(ix); T.tick(1.0);
  const saved = J(T.st()); for (let k = 0; k < 2; k++) { const s2 = JSON.parse(saved); s2.af = AF.save.clean(s2.af); T.C.setSt(s2); AF.clock.now(); const r = E.harvest1(ix, null); ok(!r.ok && s2.af.eco.inv.af_stone === 1 && s2.af.eco.due[ix] > AF.clock.now(), 'reload ' + (k + 1) + ': the seam is still spent, its timer as saved, a replay pays nothing'); } }

/* ---- late ticks, a clock set back ---- */
{ const T = boot(), E = T.E, ec = T.econ, AF = T.AF, live = AF.sites().filter(s => SLICE.includes(s.d)).slice(0, 9);
  for (const s of live) { T.at(s.ix); ec.mine(s.ix); T.tick(1.0); }
  T.wait(3600); ok(live.every(s => E.siteReady(s.ix)), 'an hour away: every seam is back by the clock alone, before any tick');
  ec.slow(0.2); ok(T.names('site:ready') === 9 && Object.keys(T.eco().due).length === 0, 'the late tick announces each once and clears its timer'); ec.slow(0.2); ec.slow(0.2); ok(T.names('site:ready') === 9, 'later ticks announce nothing more');
  /* set back */
  const s = live[0]; T.at(s.ix); ec.mine(s.ix); T.tick(1.0); const due = T.eco().due[s.ix];
  T.wallBack(2 * 864e5); AF.clock.now(); ok(!E.siteReady(s.ix) && T.eco().due[s.ix] === due, 'the device clock set back two days: the seam is not re-armed, its time unchanged');
  T.wallFwd(2 * 864e5); AF.clock.now(); ok(!E.siteReady(s.ix), 'set forward to where it was: still not back (that time was counted once)');
  T.wait(100); ok(!E.siteReady(s.ix), 'real time passes: not yet at 101 s'); T.wait(80); ok(E.siteReady(s.ix), 'back when 180 s have really passed');
  /* a module started on a save with timers running picks them up */
  T.at(s.ix); ec.mine(s.ix); T.tick(1.0); ec.destroy(); ec.start(); T.wait(181); const n0 = T.names('site:ready'); ec.slow(0.2); ok(T.names('site:ready') === n0 + 1, 'a visit that begins with seams on their timers announces them when due'); }

/* ---- kills ---- */
{ const T = boot(), E = T.E, AF = T.AF, inv = () => T.inv();
  AF.emit('af:pop:dead', { slot: 12, gen: 3, sp: 0, x: 5, y: 5 });
  ok((inv().af_part_brinebuck === 1 || inv().af_part_brinebuck === 2) && inv().af_fibre === 1 && T.eco().kills === 1, 'a regular: its named part and one binding fibre');
  const p0 = inv().af_part_brinebuck; AF.emit('af:pop:dead', { slot: 12, gen: 3, sp: 0 }); AF.emit('af:kill', { slot: 12, gen: 3, sp: 0 });
  ok(inv().af_part_brinebuck === p0 && inv().af_fibre === 1 && T.eco().kills === 1, 'the same kill told three times (two event names, a replay): paid once, the dice untouched');
  AF.emit('af:pop:dead', { slot: 12, gen: 4, sp: 'aflockclaw' }); ok(inv().af_part_lockclaw >= 1 && inv().af_fibre === 2, 'the same slot\'s next generation is a new kill; a species by its monster name');
  const b = J(T.eco()); AF.emit('af:pop:dead', { slot: 13, gen: 1, sp: 1, loot: false }); ok(J(T.eco()) === b, 'loot: false (an evacuation, a clash, a retreat): nothing');
  AF.emit('af:pop:dead', { slot: 14, gen: 1, sp: 99 }); ok(J(T.eco()) === b, 'an unknown species: nothing');
  /* no generation on the event: the population module is asked; without either the same slot inside a second is one kill */
  AF.emit('af:pop:dead', { slot: 20, sp: 2 }); AF.emit('af:kill', { slot: 20, sp: 2 }); ok(inv().af_fibre === 3, 'no generation given: two tellings of one slot inside a second are one kill');
  /* base pay only when asked */
  ok(T.X.xp === 0, 'experience is not paid here unless the event asks'); AF.emit('af:pop:dead', { slot: 30, gen: 1, sp: 3, base: true, xp: 40, coin: 1, x: 1, y: 1 }); ok(T.X.xp === 40, 'base: true: the engine\'s own gainXP with the monster\'s own experience'); }
{ /* the population module's own payload (30f: its tx, both event names, no `base`: the engine pays its own experience and coins) */
  const T = boot(), p = { tx: 'pk12g0', slot: 12, id: 'AF01-A-01', sp: 0, mon: 'afbrinebuck', species: 'brinebuck', hab: 0, d: 1, x: 5, y: 5, z: 5, fl: 0, gen: 0, seq: 1, due: 9e4, L: 10, how: '', t: 1 };
  T.AF.emit('af:pop:dead', p); T.AF.emit('af:kill', p); ok(T.inv().af_fibre === 1 && T.eco().kills === 1 && T.AF.tx.seen('pk12g0') && T.X.xp === 0 && T.X.drops.length === 0, 'the population module\'s kill: paid once under its own tx; no base pay added to the engine\'s'); }
{ /* the population module's generation */
  const T = boot({ pop: { slot: ix => ({ gen: 7 + ix }) } }), AF = T.AF;
  AF.emit('af:pop:dead', { slot: 2, sp: 0 }); AF.emit('af:kill', { slot: 2, sp: 0 }); ok(T.inv().af_fibre === 1 && AF.tx.seen('k.2.9'), 'the slot\'s generation from pop.slot(ix) makes the id k.<slot>.<gen>'); }
{ /* one in four, from the saved dice; every fifth a choice */
  const T = boot(), E = T.E, AF = T.AF; let two = 0; const N = 4000;
  for (let i = 0; i < N; i++) { const b = T.inv().af_part_capback || 0; AF.emit('af:pop:dead', { slot: i % 880, gen: 1 + Math.floor(i / 880), sp: 3 }); if ((T.inv().af_part_capback || 0) - b === 2) two++; if (T.inv().af_part_capback > 900) T.inv().af_part_capback = 0; if (T.inv().af_fibre > 900) T.inv().af_fibre = 0; }
  ok(T.eco().kills === N && Math.abs(two / N - 0.25) < 0.025, 'a second part one time in four: ' + (two / N).toFixed(3));
  ok(T.eco().pend.length === E.PEND_MAX && E.choices().every(c => c.kind === 'ref' && c.n === 1 && J(c.opts) === J(['af_ref_lockclaw', 'af_ref_capback'])), 'every fifth kill a refined part to choose, of the species\' own slot (past ' + E.PEND_MAX + ' waiting the oldest is chosen for the player)');
  /* (AF-int) none is ever lost: what is not waiting has been paid, evenly between the two kinds offered (each full at 999) */
  ok((T.inv().af_ref_lockclaw || 0) + (T.inv().af_ref_capback || 0) === N / 5 - E.PEND_MAX && Math.abs((T.inv().af_ref_lockclaw || 0) - (T.inv().af_ref_capback || 0)) <= 1, 'the ' + (N / 5 - E.PEND_MAX) + ' choices past the ' + E.PEND_MAX + ' that wait were granted: ' + T.inv().af_ref_lockclaw + ' + ' + T.inv().af_ref_capback);
  /* the same kills on the same save roll the same: no reroll by replay */
  const A = boot(), B = boot(); for (let i = 0; i < 60; i++) { A.AF.emit('af:pop:dead', { slot: i, gen: 1, sp: 5 }); B.AF.emit('af:pop:dead', { slot: i, gen: 1, sp: 5 }); B.AF.emit('af:pop:dead', { slot: i, gen: 1, sp: 5 }); }
  ok(J(A.eco()) === J(B.eco()) && A.eco().dice !== 0x2F6E2B1, 'the drops\' dice are saved: replays roll nothing, two saves with the same kills hold the same'); }
{ /* (AF-int) the choice made for the player: the kind held least of; a boss's four whole; the inbox when the bag has no room; waits on when both are full; the replay of the kill that did it pays nothing more */
  const T = boot(), E = T.E, AF = T.AF, e = T.eco(), auto = []; AF.on('af:grant', q => { if (q.why === 'auto') auto.push(q); });
  e.pend.push({ tx: 'afh:AFB-0001', k: 'boss', o: 'part', n: 4 }); while (e.pend.length < E.PEND_MAX) e.pend.push({ tx: 'k.1.' + e.pend.length, k: 'ref', o: 'ref:armour', n: 1 });
  const parts = E.ofKind('part'); parts.forEach((id, i) => { T.inv()[id] = i === 4 ? 1 : 9; }); e.kills = 4;
  AF.emit('af:pop:dead', { slot: 70, gen: 1, sp: 2 }); ok(auto.length === 1 && T.inv()[parts[4]] === 5 && e.pend.length === E.PEND_MAX && e.pend[E.PEND_MAX - 1].tx === 'k.70.1', 'a boss\'s four parts left waiting too long: four of the part held least');
  const b = J(e); AF.emit('af:pop:dead', { slot: 70, gen: 1, sp: 2 }); ok(J(e) === b, 'the same kill told again: nothing more');
  T.inv().af_ref_lockclaw = T.inv().af_ref_capback = E.CAP; e.kills = 9; AF.emit('af:pop:dead', { slot: 71, gen: 1, sp: 2 }); ok(e.inbox.length === 1 && auto[1].queued && e.pend.length === E.PEND_MAX, 'no room for any kind: into the inbox');
  while (e.inbox.length < E.INBOX_MAX) e.inbox.push({ tx: 'x', l: 'af_ref_lockclaw*1', t: 0 }); e.kills = 14; AF.emit('af:pop:dead', { slot: 72, gen: 1, sp: 2 }); const c2 = AF.save.clean(clone(T.st().af)); ok(e.pend.length === E.PEND_MAX + 1 && c2.eco.pend.length === E.PEND_MAX + 1, 'both full: it goes on waiting, through a reload too'); }
{ const T = boot(), E = T.E, AF = T.AF; for (let i = 0; i < 4; i++) AF.emit('af:pop:dead', { slot: i, gen: 1, sp: 6 });
  ok(E.choices().length === 0, 'four kills: no choice yet'); AF.emit('af:pop:dead', { slot: 4, gen: 1, sp: 6 });
  const c = E.choices(); ok(c.length === 1 && J(c[0].opts) === J(['af_ref_brinebuck', 'af_ref_reedvolt', 'af_ref_cinderquill']) && T.log.includes('A refined part to choose'), 'the fifth: a refined weapon part to choose (a Cinderquill\'s slot is the weapon)');
  ok(!E.choose(0, 'af_ref_capback').ok && !E.choose(3, 'af_ref_reedvolt').ok, 'only what was offered');
  ok(E.choose(0, 'af_ref_reedvolt').ok && T.inv().af_ref_reedvolt === 1 && E.choices().length === 0, 'chosen: granted');
  ok(!E.choose(0, 'af_ref_reedvolt').ok && T.inv().af_ref_reedvolt === 1, 'once');
  const saved = clone(T.st()); AF.emit('af:pop:dead', { slot: 5, gen: 1, sp: 6 }); for (let i = 6; i < 10; i++) AF.emit('af:pop:dead', { slot: i, gen: 1, sp: 6 });
  const s2 = clone(T.st()); s2.af = AF.save.clean(s2.af); ok(s2.af.eco.pend.length === 1 && s2.af.eco.pend[0].tx === 'k.9.1', 'a choice that waits is in the save'); void saved; }

/* ---- bosses ---- */
{ const T = boot(), E = T.E, AF = T.AF;
  AF.emit('af:hunt:dead', { id: 'b7', sp: 0, rk: 'afh:b7', reward: true, trophy: 'Heartwood plate' });
  ok(T.inv().af_trophy_thornwake === 1 && T.inv().af_cat === 3, 'a boss kill: its named trophy and 3 catalysts');
  const c = E.choices(); ok(c.length === 1 && c[0].kind === 'boss' && c[0].n === 4 && c[0].opts.length === 7, 'and 4 ordinary parts to choose among the seven');
  AF.emit('af:hunt:dead', { id: 'b7', sp: 0, rk: 'afh:b7', reward: true }); AF.emit('af:hunt:dead', { id: 'b7', sp: 0, rk: 'afh:b7', reward: true });
  ok(T.inv().af_trophy_thornwake === 1 && T.inv().af_cat === 3 && E.choices().length === 1, 'told three times: one reward');
  ok(E.choose(0, 'af_part_veilwing').ok && T.inv().af_part_veilwing === 4 && !E.choose(0, 'af_part_veilwing').ok, 'the four parts, once');
  const b = J(T.eco()); AF.emit('af:hunt:dead', { id: 'b8', sp: 6, rk: 'afh:b8', reward: false }); AF.emit('af:hunt:dead', { id: 'b9', sp: 6, rk: 'afh:b9' }); AF.emit('af:hunt:yield', { id: 'b8', sp: 6 }); AF.emit('af:hunt:clash:end', { id: 'b8' }); AF.emit('af:hunt:flee', { id: 'b8' });
  ok(J(T.eco()) === b, 'a clash, a yield, a retreat, a death without a reward: nothing');
  AF.emit('af:hunt:dead', { id: 'b8', sp: 6, rk: 'afh:b8', reward: true }); ok(T.inv().af_trophy_nacrecoil === 1 && T.inv().af_cat === 6, 'each boss its own trophy');
  /* after a reload the reward key is still spent */
  const s2 = clone(T.st()); s2.af = AF.save.clean(s2.af); T.C.setSt(s2); AF.emit('af:hunt:dead', { id: 'b8', sp: 6, rk: 'afh:b8', reward: true }); ok(s2.af.eco.inv.af_trophy_nacrecoil === 1, 'after a reload the same reward key pays nothing'); }

/* ---- the exchange's ratios (the logic; its panel is pass 2) ---- */
{ const T = boot(), E = T.E, st = T.st(), inv = () => T.inv(), give = (id, k) => E.grant('x.' + id + '.' + Math.random().toString(36).slice(2, 8), [[id, k]]);
  give('af_gem_water', 2); give('af_gem_fire', 2);
  ok(E.exchange('gem1', 'gem:quartz').ok && st.gems.quartz === 1 && (inv().af_gem_water || 0) + (inv().af_gem_fire || 0) === 1, '3 of any gem for 1 chosen gem of the grade (an evolution gem)');
  ok(!E.exchange('gem1', 'gem:amethyst').ok && !st.gems.amethyst, 'one gem left: refused whole');
  ok(!E.exchange('gem1', 'gem:emerald').ok && !E.exchange('gem1', 'gem:starstone').ok && !E.exchange('gem1', 'cur:crystals').ok, 'not across grades, never a Starstone, never crystals');
  give('af_gem2_dark', 3); ok(E.exchange('gem2', 'gem:sapphire').ok && st.gems.sapphire === 1 && !inv().af_gem2_dark, '3 flawless for an emerald or a sapphire');
  give('af_gem_ice', 3); ok(E.exchange('gem1', 'af_gem_ice').ok === false, 'a gem is not paid for with itself'); give('af_gem_wind', 3); ok(E.exchange('gem1', 'af_gem_ice').ok && inv().af_gem_ice === 4, '3 others for 1 chosen forest gem');
  give('af_part_brinebuck', 4); ok(E.exchange('part', 'af_part_veilwing').ok && inv().af_part_veilwing === 1 && !inv().af_part_brinebuck, '4 common parts for 1 chosen part');
  give('af_fibre', 8); ok(E.exchange('fibre', 'af_ref_capback').ok && inv().af_ref_capback === 1 && !inv().af_fibre, '8 fibres for 1 chosen refined part');
  give('af_cat', 8); ok(E.exchange('cat', 'wmat:ember').ok && st.wmats.ember === 1 && inv().af_cat === 5, '3 catalysts for 1 chosen rare material');
  ok(E.exchange('fuse').ok && st.fusionStones === 1 && !inv().af_cat, '5 catalysts for 1 Fusion Stone'); ok(!E.exchange('fuse').ok && st.fusionStones === 1, 'and not without them');
  give('af_cat2', 4); ok(E.exchange('cat2').ok && st.wmats.star === 1 && E.exchange('catdown').ok && inv().af_cat === 2 && !inv().af_cat2, '3 high-grade for a Dragonstar Heart; 1 for 2 catalysts');
  give('af_stone', 3); ok(E.exchange('stone1').ok && st.wmats.iron === 1 && E.exchange('stone2').ok && st.wmats.moon === 1 && !inv().af_stone, 'the upgrade stone: 1 an Iron Stone, 2 a Moonsilver Stone');
  give('af_trophy_raku', 1); ok(E.exchange('trophy', 'gem:starstone').ok && st.gems.starstone === 1 && !inv().af_trophy_raku, 'a trophy refined into a Starstone');
  ok(st.crystals === 77 && st.coins === 300, 'no exchange touched crystals or coins');
  /* nothing the exchange gives can be handed back */
  const outs = new Set(); E.EX.forEach(x => x.out.forEach(o => outs.add(o))); const ins = new Set(); E.EX.forEach(x => x.in.forEach(q => (E.POOLS[q[0]] || [q[0]]).forEach(i => ins.add(i))));
  ok(Array.from(outs).filter(o => !E.ITEMS[o]).every(o => !ins.has(o)), 'what leaves for the game\'s own pouches never comes back in (one way)'); }

/* ---- (v635 P2-exchange) the camp screen's rules: shown before paid, kept items, one press one trade, a full bag, nothing left without a use ---- */
{ const T = boot(), E = T.E, st = T.st(), inv = () => T.inv(); let k = 0; const give = (id, m) => E.grant('y.' + (++k), [[id, m]]), all = () => J([T.eco().inv, st.gems, st.wmats, st.fusionStones]);
  give('af_gem_water', 5); give('af_gem_fire', 2); let b = all(), q = E.quote('gem1', 'gem:quartz', { times: 2 });
  ok(q.ok && q.max === 2 && J(q.paid) === '[["af_gem_water",5],["af_gem_fire",1]]' && J(q.got) === '[["gem:quartz",2]]' && all() === b, 'a quote says what will be paid and changes nothing');
  let r = E.exchange('gem1', 'gem:quartz', { times: 2, pay: q.paid, tx: T.AF.tx.next('ex') }); ok(r.ok && J(r.paid) === J(q.paid) && st.gems.quartz === 2 && J(inv()) === '{"af_gem_fire":1}', 'and exactly that is paid');
  give('af_gem_water', 9); const tx = T.AF.tx.next('ex'); ok(E.exchange('gem1', 'gem:citrine', { tx }).ok, 'a button\'s trade'); b = all(); r = E.exchange('gem1', 'gem:citrine', { tx }); ok(!r.ok && r.why === 'dup' && all() === b, 'pressed twice: paid once, given once');
  q = E.quote('gem1', 'gem:citrine', { keep: ['af_gem_water'] }); ok(!q.ok && q.why === 'short' && q.need[0].have === 1 && !E.exchange('gem1', 'gem:citrine', { keep: ['af_gem_water'] }).ok && all() === b, 'what the player keeps is not paid with');
  st.gems.citrine = 99; b = all(); q = E.quote('gem1', 'gem:citrine'); r = E.exchange('gem1', 'gem:citrine'); ok(q.why === 'full' && r.why === 'full' && all() === b, 'no room for a hundredth gemstone: refused, nothing taken'); st.gems.citrine = 98; q = E.quote('gem1', 'gem:citrine', { times: 2 }); ok(q.why === 'full' && q.max === 1 && E.quote('gem1', 'gem:citrine').ok, 'room for one: one trade');
  give('af_trophy_thornwake', 1); st.gems.starstone = 99; r = E.exchange('trophy', 'gem:starstone'); ok(!r.ok && r.why === 'full' && inv().af_trophy_thornwake === 1, 'a trophy is not lost to a full pouch'); r = E.exchange('trophy', 'af_cat2'); ok(r.ok && inv().af_cat2 === 2 && !inv().af_trophy_thornwake, 'the same trophy for 2 High-grade Catalysts'); give('af_trophy_nacrecoil', 1); ok(E.exchange('trophy', 'wmat:star').ok && st.wmats.star === 1, 'or a Dragonstar Heart');
  give('af_ref_capback', 2); give('af_ref_saltstilt', 1); ok(E.exchange('ref', 'af_ref_brinebuck').ok && inv().af_ref_brinebuck === 1 && !inv().af_ref_capback && !inv().af_ref_saltstilt, '3 refined parts of armour and headgear for 1 refined weapon part');
  give('af_polish', 4); give('af_resin', 2); ok(E.exchange('herb', 'af_ref_reedvolt').ok && inv().af_ref_reedvolt === 1 && !inv().af_polish && !inv().af_resin, 'six herbs and mushrooms, mixed, for 1 chosen refined part');
  /* the words */
  const u = E.EX_UI.find(x => x.id === 'cat'); ok(E.whyNot(u, E.quote('cat', 'wmat:sky')) === 'Needs 3 Catalysts, you have none.', 'a plain reason: ' + E.whyNot(u, E.quote('cat', 'wmat:sky')));
  /* the screen offers what the rules know, says the rates they have, and everything the forest gives in play ends in a store of the game */
  ok(E.EX_UI.every(x => { const X = E.EX.find(y => y.id === x.id); return X && !(X.pass > 1) && (x.get || X.out).every(o => X.out.includes(o)); }) && !E.EX_UI.some(x => x.id === 'page'), 'every row is a live rule and offers its own outputs; the study page is left out');
  ok(E.EX_UI.every(x => +x.take.match(/^\d+/)[0] === E.EX.find(y => y.id === x.id).in[0][1]), 'the counts written are the counts paid');
  const use = new Set(); for (let i = 0; i < 9; i++) for (const x of E.EX_UI) { const X = E.EX.find(y => y.id === x.id); if ((x.get || X.out).some(o => !E.ITEMS[o] || use.has(o))) X.in.forEach(p => (E.POOLS[p[0]] || [p[0]]).forEach(o => use.add(o))); }
  const given = new Set(); E.SOURCES.filter(s => !(s.pass > 1)).forEach(s => s.gives.forEach(o => given.add(o))); const dead = Array.from(given).filter(o => !use.has(o)); ok(given.size > 30 && !dead.length, 'all ' + given.size + ' things that can be collected lead to something the game uses' + (dead.length ? ': not ' + dead : ''));
  ok(E.EX_UI.every(x => (x.get || E.EX.find(y => y.id === x.id).out).every(o => E.useOf(o))), 'and every output offered says what it is good for'); }

/* (v635 P2-exchange) forty random bags of an earlier version's save, loaded, then traded by the screen's own rows until nothing goes: every trade pays and gives exactly its rate, no count goes under nought or over its cap, and what is left over is less than one more trade */
{ let trades = 0, fine = true, left = true; const rnd = (() => { let q = 77; return () => ((q = (q * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff); })();
  for (let b = 0; b < 40; b++) { const T = boot(), E = T.E, st = T.st(), eco = T.AF.save.fresh(); for (const id of E.ORDER) if (rnd() < 0.7) eco.eco.inv[id] = Math.floor(rnd() * (b < 5 ? 999 : 30)) + 1; st.af = T.AF.save.clean(clone(eco)); st.gems = b % 3 ? {} : { starstone: 98, quartz: 97 };
    const G = id => E.have(id), tot = () => { const o = {}; E.ORDER.concat(['gem:quartz', 'gem:amethyst', 'gem:citrine', 'gem:emerald', 'gem:sapphire', 'gem:starstone', 'wmat:iron', 'wmat:moon', 'wmat:sky', 'wmat:ember', 'wmat:star', 'cur:fusionStones']).forEach(id => { o[id] = G(id); }); return o; };
    for (let i = 0, idle = 0; idle < 200 && i < 1500; i++) { const u = E.EX_UI[Math.floor(rnd() * E.EX_UI.length)], X = E.EX.find(x => x.id === u.id), O = u.get || X.out, o = O[Math.floor(rnd() * O.length)], q = E.quote(u.id, o, {}); if (!q.max) { idle++; continue; } idle = 0; const k = 1 + Math.floor(rnd() * q.max), p = E.quote(u.id, o, { times: k }), was = tot(), r = E.exchange(u.id, o, { times: k, pay: p.paid, tx: T.AF.tx.next('ex') }), is = tot(); trades++;
      const want = Object.assign({}, was); p.paid.forEach(([id, n]) => { want[id] -= n; }); want[o] += p.got[0][1]; if (!r.ok || J(want) !== J(is) || Object.keys(is).some(id => is[id] < 0 || is[id] > E.capOf(id)) || p.paid.reduce((s, x) => s + x[1], 0) !== X.in.reduce((s, x) => s + x[1], 0) * k) fine = false; }
    for (const u of E.EX_UI) { const O = u.get || E.EX.find(x => x.id === u.id).out; for (const o of O) { const q = E.quote(u.id, o, {}); if (q.max === 0 && q.why !== 'short' && q.why !== 'full') left = false; } } if (st.crystals !== 77 || st.coins !== 300) fine = false; }
  ok(fine && trades > 1000, trades + ' trades from 40 loaded bags: each paid and gave exactly its rate, nothing below nought or past its cap, crystals and coins untouched'); ok(left, 'whatever cannot be traded has a reason'); }

/* ---- the save branch ---- */
{ const T = boot(), AF = T.AF, f = AF.save.fresh().eco;
  ok(J(f) === '{"v":1,"inv":{},"due":{},"gen":{},"ore":0,"kills":0,"dice":49734321,"inbox":[],"pend":[],"gat":{},"bon":{},"pin":""}', 'a fresh branch: ' + J(f));
  ok(J(AF.save.clean(undefined).eco) === J(f) && J(AF.save.clean({ eco: 'x' }).eco) === J(f), 'an old save (no forest, or rubbish): a fresh branch');
  const dirty = { eco: { v: 9, inv: { af_stone: 5.9, af_cat: -2, af_gem_water: 1e9, crystals: 50, 'cur:crystals': 5, junk: 1 }, due: { 3: 5000.7, 999: 1, x: 2, 4: -1 }, gen: { 3: 2, 200: 1 }, ore: 7.5, kills: 'x', dice: 12.7, inbox: [{ tx: 'm.1.0', l: 'af_stone*1,af_cat*2', t: 5 }, { tx: 'bad id', l: 'af_stone*1' }, { tx: 'ok', l: 'cur:crystals*5' }, { tx: 'ok2', l: 'nope*1' }], pend: [{ tx: 'k.1.1', k: 'ref', o: 'ref:armour', n: 1 }, { tx: 'k.1.2', k: 'ref', o: 'cur:crystals', n: 1 }, { tx: 'k', k: 'zzz', o: 'part', n: 1 }], gat: { 'AF01-G1': 9, bad: 1 }, bon: { 1: { s: 2, a: 1, u: 77 }, 99: {} }, pin: 'wep.bs.n.3', more: 1 } };
  const c = AF.save.clean(dirty).eco;
  ok(J(c.inv) === '{"af_gem_water":999,"af_stone":5}' && J(c.due) === '{"3":5000}' && J(c.gen) === '{"3":2}' && c.ore === 7 && c.kills === 0 && c.dice === 12, 'counts floored and capped, unknown items and bad timers dropped: ' + J([c.inv, c.due, c.gen]));
  ok(c.inbox.length === 1 && c.inbox[0].tx === 'm.1.0' && c.pend.length === 1 && J(c.gat) === '{"AF01-G1":9}' && J(c.bon) === '{"1":{"s":2,"a":1,"u":77}}' && c.pin === 'wep.bs.n.3' && !('more' in c), 'inbox and choices keep only well-formed entries; nothing in them can name crystals');
  ok(J(AF.save.clean(clone({ eco: c })).eco) === J(c), 'cleaning is a fixed point');
  const walk = (v, inArr) => { if (Array.isArray(v)) { if (inArr) return false; return v.every(x => walk(x, true)); } if (v && typeof v === 'object') return Object.values(v).every(x => walk(x, false)); return true; };
  ok(walk(c, false), 'no array directly inside an array');
  /* a full, busy branch stays small */
  const big = AF.save.fresh(); for (const id of T.E.ORDER) big.eco.inv[id] = 999; for (let i = 0; i < 144; i++) { big.eco.due[i] = 1.7e12 + i; big.eco.gen[i] = 12345; } for (let i = 0; i < T.E.INBOX_MAX; i++) big.eco.inbox.push({ tx: 'm.100.' + i, l: 'af_gem2_thunder*4,af_stone*1,af_cat2*1', t: 1.7e12 }); for (let i = 0; i < T.E.PEND_MAX; i++) big.eco.pend.push({ tx: 'k.879.' + i, k: 'ref', o: 'ref:headgear', n: 4 });
  const size = J(AF.save.clean(big).eco).length; ok(size < 10000, 'the branch at its fullest: ' + size + ' bytes of JSON'); }

/* ---- the module tidies up ---- */
{ const T = boot(), AF = T.AF; const before = AF.listeners(); T.econ.destroy(); AF.scope.close(); ok(AF.listeners('af:pop:dead') === 0 && AF.listeners('af:hunt:dead') === 0 && AF.listeners() < before, 'a visit\'s listeners are gone with the visit'); }

console.log(bad ? `${bad} of ${n} FAILED` : `ok: ${n} checks`);
process.exit(bad ? 1 : 0);
