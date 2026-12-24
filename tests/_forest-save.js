// (AF-stage) Ancient Forest: the save sub-tree's shared branch, the forest clock, transactions and the loot sweep
// (src/js/30k3-forest-save.js on 30a + 30b). Node only:   node tests/_forest-save.js
// The game's own bankers are stand-ins here (what they do to the save is the browser fixture test's business:
// tests/_forest-save-fixture.js); this test is about once-only, monotonic and nothing-changes-on-a-replay.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const J = v => JSON.stringify(v), clone = v => JSON.parse(JSON.stringify(v));
function boot() {
  const C = { console, writes: 0, touches: 0, hud: 0, banked: { gems: [], accs: [], mats: [] } };
  vm.createContext(C);
  vm.runInContext(`var st = null, GEMS = { quartz: 1, amethyst: 1, starstone: 1 };
    function saveLocalNow() { writes++; } var Store = { touch() { touches++; } };
    function coinMul() { return st.stage >= 5 ? 1.2 : st.stage >= 3 ? 1.1 : 1; }
    function bankGems(g) { g.forEach(k => { st.gems[k] = Math.min(99, (st.gems[k] || 0) + 1); banked.gems.push(k); }); return []; }
    function accBank(l) { l.forEach(a => { st.accs.push(a); banked.accs.push(a.u); }); return { kept: l, scrapped: 0 }; }
    function wepMatLines(l) { l.forEach(m => { st.wmats[m] = (st.wmats[m] || 0) + 1; banked.mats.push(m); }); return []; }
    function updateHud() { hud++; }`, C);
  vm.runInContext(rd('30a-forest-data.js') + '\n' + rd('30b-forest-core.js') + '\n' + rd('30k3-forest-save.js') + '\n;this.AF = AF;', C);
  return C;
}
const newSt = C => ({ stage: 1, coins: 300, gems: {}, accs: [], wmats: {}, dun: { kills: 0 }, af: C.AF.save.fresh() });

/* ---- the branch ---- */
{ const C = boot(), AF = C.AF, f = AF.save.fresh();
  ok(J(f) === '{"v":1,"core":{"clk":0,"wall":0,"txn":0,"txl":0,"tx":[],"n":0,"in":0,"at":null}}', 'a fresh sub-tree: ' + J(f));
  ok(J(AF.save.clean(undefined)) === J(f) && J(AF.save.clean(null)) === J(f) && J(AF.save.clean('x')) === J(f) && J(AF.save.clean({})) === J(f), 'an old save (no st.af, or rubbish) gets a fresh sub-tree');
  const dirty = { v: 1, junk: { a: 1 }, core: { clk: 12345.9, wall: -5, txn: 'x', txl: 99, tx: ['ok:1', 7, 'has space', 'ok:1', 'g.loot.z'], n: 3.7, in: 'yes', at: [1, 306.504, 674.499, 0], more: 1 } };
  const c = AF.save.clean(dirty).core;
  ok(c.clk === 12345 && c.wall === 0 && c.n === 3 && c.in === 1 && !('more' in c), 'numbers floored and clamped, unknown fields dropped');
  ok(J(c.tx) === '["ok:1","g.loot.z"]' && c.txn === 35 && c.txl === 0, 'the id ring keeps well-formed ids once; the counter is brought up to the newest generated id (z = 35): ' + J(c.tx) + ' ' + c.txn);
  ok(J(c.at) === '[1,306.5,674.5,0]', 'the last foothold: district, x, y, floor: ' + J(c.at));
  for (const bad of [[0, 1, 1, 0], [13, 1, 1, 0], [1, -1, 1, 0], [1, 1, 9999, 0], [1, 1, 1], [1, NaN, 1, 0], 'x', [1.5, 1, 1, 0], [1, 1, 1, 64]]) ok(AF.save.clean({ core: { at: bad } }).core.at === null, 'a bad foothold is dropped: ' + J(bad));
  ok(J(AF.save.clean({ core: 'x' }).core) === J(f.core) || AF.save.clean({ core: 'x' }).core.clk === 0, 'a branch that is not an object starts clean');
  const walk = (v, inArr) => { if (Array.isArray(v)) { if (inArr) return false; return v.every(x => walk(x, true)); } if (v && typeof v === 'object') return Object.values(v).every(x => walk(x, false)); return true; };
  ok(walk(AF.save.clean(dirty), false), 'no array directly inside an array (a document store may refuse it)');
  ok(J(AF.save.clean(clone(AF.save.clean(dirty)))) === J(AF.save.clean(dirty)), 'cleaning is a fixed point (a round trip through JSON changes nothing)');
}
/* ---- the clock ---- */
{ const C = boot(), AF = C.AF; let wall = 1.7e12, perf = 5000; AF.clock.src({ wall: () => wall, perf: () => perf });
  ok(AF.clock.now() === 0, 'no save, no clock');
  C.st = newSt(C);
  ok(AF.clock.now() === 0 && C.st.af.core.wall === wall, 'a first reading: zero, and the device time noted');
  perf += 1000; wall += 1000; ok(AF.clock.now() === 1000, 'a second of play is a second');
  perf += 250.5; wall += 250; AF.clock.now(); perf += 250.5; wall += 251; ok(AF.clock.now() === 1501, 'fractions of a millisecond are carried, the saved value stays whole: ' + AF.clock.now());
  wall += 3600e3; ok(AF.clock.now() === 1501 + 3600e3, 'an hour with the page asleep (no session time) counts by device time');
  const t0 = AF.clock.now(), w0 = wall;
  wall -= 2 * 864e5; ok(AF.clock.now() === t0, 'the device clock set back two days: the forest clock holds');
  perf += 5000; ok(AF.clock.now() === t0 + 5000, 'and real time still passes while it is set back');
  wall = w0; ok(AF.clock.now() === t0 + 5000, 'set forward again to where it was: nothing a second time');
  wall = w0 + 9000; perf += 9000; ok(AF.clock.now() === t0 + 14000, 'past the old mark: time again, once (session and device agree)');
  { const w1 = wall, p1 = perf, c1 = AF.clock.now(), base = wall; for (let f = 0; f < 3600; f++) for (let i = 0; i < 40; i++) { perf = p1 + (f + i / 100) * (1000 / 60); wall = base + Math.floor(perf - p1); AF.clock.now(); } const r = (AF.clock.now() - c1) / (perf - p1); ok(Math.abs(r - 1) < 0.002, 'asked forty times a frame for a minute, the clock runs at the pace of real time (' + r.toFixed(3) + '; it ran up to 1.6 times too fast)'); void w1; }
  const t1 = AF.clock.now(); wall += 60 * 864e5; ok(AF.clock.now() === t1 + AF.clock.AWAY_CAP, 'sixty days away count as fourteen (the cap the save system has)');
  /* a seam on a timer: rollback never re-arms it */
  const due = AF.clock.now() + 180e3; perf += 60e3; wall += 60e3; ok(AF.clock.now() < due, 'a 180 s seam is not back after 60 s');
  const wHigh = wall; wall += 864e5; ok(AF.clock.now() >= due, 'a day later it is');
  const due2 = AF.clock.now() + 180e3;   /* harvested, timer set again */
  wall = wHigh; ok(AF.clock.now() < due2, 'clock set back a day: not due');
  wall = wHigh + 864e5; ok(AF.clock.now() < due2, 'set forward to the same day again: still not due (that day was already counted)');
  perf += 180e3; wall += 180e3; ok(AF.clock.now() >= due2, 'three real minutes later it is due');
  /* saved and loaded: it goes on from the saved value; a different save brings its own clock */
  const saved = clone(C.st), tSaved = AF.clock.now();
  const C2 = boot(); let w2 = wall + 5000, p2 = 77; C2.AF.clock.src({ wall: () => w2, perf: () => p2 }); C2.st = Object.assign(clone(saved), { af: C2.AF.save.clean(saved.af) });
  ok(C2.AF.clock.now() === tSaved + 5000, 'reloaded five seconds later: five seconds on, whatever the new session\'s own counter says');
  const older = clone(saved); older.af.core.clk = 1000; older.af.core.wall = w2; C2.st = Object.assign(older, { af: C2.AF.save.clean(older.af) });
  ok(C2.AF.clock.now() === 1000, 'another save adopted (an older one from the account): its own clock, not the session\'s latch');
  C2.st = null; ok(typeof C2.AF.clock.now() === 'number', 'no save again: the clock reads without throwing');
  const C3 = boot(); let w3 = 1.6e12; C3.AF.clock.src({ wall: () => w3, perf: () => 0 }); const far = newSt(C3); far.af.core.wall = 4e12; far.af.core.clk = 500; C3.st = far;
  ok(C3.AF.clock.now() === 500, 'a save whose mark is in the far future (a device that once had a wrong date) loads');
  let p3 = 0; C3.AF.clock.src({ wall: () => w3, perf: () => p3 }); C3.AF.clock.now(); p3 += 30e3; ok(C3.AF.clock.now() === 30500, 'and its clock still runs with real play');
}
/* ---- transactions ---- */
{ const C = boot(), AF = C.AF; C.st = newSt(C); const st = C.st;
  const a = AF.tx.next('loot'), b = AF.tx.next('loot'), c0 = AF.tx.next();
  ok(a === 'g.loot.1' && b === 'g.loot.2' && c0 === 'g.t.3', 'ids come from a saved counter: ' + [a, b, c0]);
  let runs = 0; const r1 = AF.tx.grant(a, s => { runs++; s.coins += 50; return 'yes'; });
  ok(r1.ok && r1.out === 'yes' && runs === 1 && st.coins === 350 && AF.tx.waiting && C.writes === 0, 'a grant applies once and asks for the write'); AF.tx.flush(); ok(C.writes === 1 && C.touches === 1 && !AF.tx.waiting, 'one write (this browser and the account queue)');
  const snap = J(st), w = C.writes; const r2 = AF.tx.grant(a, s => { runs++; s.coins += 50; });
  ok(!r2.ok && r2.dup && runs === 1 && J(st) === snap && C.writes === w, 'the same id again: refused, nothing changes, nothing written');
  for (let k = 0; k < 20; k++) AF.tx.grant(a, s => { s.coins += 1e6; }); ok(J(st) === snap, 'twenty more taps of the same grant: nothing');
  const r3 = AF.tx.grant(b, () => false); ok(!r3.ok && r3.why === 'refused' && !AF.tx.seen(b) && J(st) === snap, 'a grant that refuses (a full bag) is not recorded');
  const r4 = AF.tx.grant(b, s => { s.coins += 7; }); ok(r4.ok && st.coins === 357, 'and may be tried again');
  const r5 = AF.tx.grant(c0, () => { throw new Error('x'); }); ok(!r5.ok && r5.why === 'threw' && !AF.tx.seen(c0), 'a grant that throws is not recorded');
  ok(!AF.tx.grant('bad id', () => {}).ok && !AF.tx.grant(a + 'x'.repeat(60), () => {}).ok && !AF.tx.grant('fine', null).ok, 'a malformed id or no function is refused');
  ok(AF.tx.grant('mine:AF01-A:7', s => { s.coins += 1; }).ok && !AF.tx.grant('mine:AF01-A:7', s => { s.coins += 1; }).ok && st.coins === 358, 'a module\'s own id (a seam and its generation) works the same');
  /* the ring and the low-water mark */
  const first = AF.tx.next('x'); AF.tx.grant(first, s => { s.coins += 1; });
  for (let k = 0; k < 80; k++) AF.tx.grant(AF.tx.next('x'), s => { s.coins += 1; });
  ok(st.af.core.tx.length === 64 && st.af.core.tx.indexOf(first) < 0, 'the ring keeps the last 64 ids');
  const before = J(st); ok(AF.tx.seen(first) && AF.tx.seen(a) && !AF.tx.grant(first, s => { s.coins += 999; }).ok && !AF.tx.grant(a, s => { s.coins += 999; }).ok && J(st) === before, 'an id pushed out of the ring is still refused (the low-water mark): a stale callback grants nothing');
  /* through a save and a load */
  const C2 = boot(); C2.st = Object.assign(clone(st), { af: C2.AF.save.clean(clone(st.af)) });
  const lastId = st.af.core.tx[63]; const b2 = J(C2.st);
  ok(!C2.AF.tx.grant(lastId, s => { s.coins += 5; }).ok && !C2.AF.tx.grant(first, s => { s.coins += 5; }).ok && J(C2.st) === b2, 'after a reload the same ids are still refused');
  const nx = C2.AF.tx.next('x'); ok(!st.af.core.tx.includes(nx) && C2.st.af.core.txn === st.af.core.txn + 1, 'and the counter goes on: no id is ever made twice');
  /* an old save put back (a rollback of the whole save): consistent, nothing to gain within it */
  const old = clone(st); AF.tx.grant(AF.tx.next('y'), s => { s.coins += 100; }); const C3 = boot(); C3.st = Object.assign(clone(old), { af: C3.AF.save.clean(clone(old.af)) });
  ok(C3.st.coins === old.coins && C3.AF.tx.seen(lastId), 'a save put back holds exactly what it held: the coins of that moment and the ids of that moment');
}
/* ---- the loot sweep ---- */
{ const C = boot(), AF = C.AF; C.st = newSt(C); const st = C.st; st.stage = 3;
  const run = { coins: 105, gems: ['quartz', 'starstone'], accs: [{ u: 'a1', t: 'ring' }], mats: ['iron', 'iron', 'moon'], kills: 9 };
  const game = { takeLoot() { const L = clone(run); run.coins = 0; run.gems = []; run.accs = []; run.mats = []; run.kills = 0; return L; } };
  ok(AF.loot.size(run) === 111, 'size counts what waits');
  const got = AF.loot.sweep(game);
  ok(got && got.coins === 116 && got.gems === 2 && got.accs === 1 && got.mats === 3 && got.kills === 9, 'a sweep banks the run: coins by the game\'s own multiplier (105 x 1.1 = 116), the rest whole: ' + J(got));
  ok(st.coins === 416 && st.gems.quartz === 1 && st.gems.starstone === 1 && st.accs.length === 1 && st.wmats.iron === 2 && st.wmats.moon === 1 && st.dun.kills === 9, 'into the save');
  AF.tx.flush(); ok(C.writes === 1 && C.hud === 1 && AF.tx.seen(got.tx), 'one transaction, one write');
  const snap = J(st), w = C.writes; ok(AF.loot.sweep(game) === null && J(st) === snap && C.writes === w, 'a second sweep with nothing new: nothing banked, nothing written, no id spent');
  ok(AF.loot.bank({ coins: 0, gems: [], accs: [], mats: [], kills: 0 }) === null && AF.loot.bank(null) === null && AF.loot.sweep(null) === null && AF.loot.sweep({}) === null, 'empty hands, no stage or a stage without the hook: nothing');
  ok(AF.loot.bank({ coins: -50, gems: ['nonsense', 7], accs: [null, 'x'], mats: [3], kills: -2 }) === null && J(st) === snap, 'rubbish banks nothing');
  run.coins = 10; let heard = null; AF.on('af:loot', o => { heard = o; }); AF.loot.sweep(game); ok(st.coins === 427 && heard && heard.coins === 11, 'the next pickings are banked when they come (af:loot says what)');
  st.coins = 1e9 - 3; AF.loot.bank({ coins: 100 }); ok(st.coins === 1e9, 'coins stay under the save\'s own cap');
  C.st = null; ok(AF.loot.bank({ coins: 5 }) === null, 'no save: nothing');
}
/* ---- the visit's marks ---- */
{ const C = boot(), AF = C.AF; C.st = newSt(C);
  const v1 = AF.visit.begin(); ok(v1.first && !v1.resumed && AF.visit.count === 1 && AF.visit.inside && C.writes === 1, 'the first visit is marked and written');
  AF.visit.at(5, 363.512, 451.5, 2); ok(J(C.st.af.core.at) === '[5,363.51,451.5,2]' && AF.visit.last.d === 5, 'the last safe foothold');
  AF.visit.at(99, 1, 1, 0); AF.visit.at(1, NaN, 1, 0); ok(AF.visit.last.d === 5, 'a bad one is ignored');
  const v2 = AF.visit.begin(); ok(!v2.first && v2.resumed, 'entering again without having left (a reload in the middle): seen');
  AF.visit.end(); ok(!AF.visit.inside && AF.visit.count === 2, 'left');
  const v3 = AF.visit.begin(); ok(!v3.first && !v3.resumed, 'a clean third visit');
  ok(J(C.st.af).length < 24000, 'the sub-tree is small: ' + J(C.st.af).length + ' bytes of 24,000');
}
console.log(bad ? `${bad} of ${n} FAILED` : `forest save: ${n} checks passed`);
process.exit(bad ? 1 : 0);
