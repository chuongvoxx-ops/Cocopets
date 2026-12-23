// (AF-data) Ancient Forest: the shared core (src/js/30b-forest-core.js, AF) on the generated data. Node only:   node tests/_forest-core.js
// The indices (880 slots, 144 seams, 72 traps, 36 devices, 36 courses), the fixed graph and its routes, the event bus, the
// module registry, the save sub-tree's registry, the monotonic clock and the dice whose state can be saved.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const warns = []; const AF = vm.runInNewContext(rd('30a-forest-data.js') + '\n' + rd('30b-forest-core.js') + '\n;AF', { console: { warn: (...a) => warns.push(a.join(' ')) } });
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const D = AF.D;
/* indices */
const S = AF.slots(); ok(S.length === 880 && S.every((s, i) => s.ix === i), 'slots dense 0..879'); ok(new Set(S.map(s => s.id)).size === 880, 'slot ids unique');
ok(S.every(s => AF.slotIx(s.id) === s.ix && AF.slotId(s.ix) === s.id), 'slot id <-> index'); ok(AF.slotIx('nope') === -1 && AF.slotId(9999) === null, 'unknown slot');
ok(AF.slotId(0) === 'AF01-A-01' && AF.slotId(879) === 'AF12-L-07', 'first and last slot ids');
ok(AF.sites().length === 144 && AF.sites().every((s, i) => s.ix === i), 'seams dense'); ok(AF.sites().filter(s => s.rich).length === 24, '24 rich seams');
ok(AF.traps().length === 72 && AF.traps().every((t, i) => t.ix === i), 'traps dense'); ok(AF.devices().length === 36 && AF.devices().every((d, i) => d.ix === i && d.ends.length === 2), 'devices dense, two ends each');
ok(AF.courses().length === 36 && AF.courses().every((c, i) => c.ix === i), 'courses dense');
for (const s of S) { const z = AF.district(s.d), p = z.plot; if (!(s.x > p[0] - 4 && s.x < p[0] + p[2] + 4 && s.y > p[1] - 4 && s.y < p[1] + p[3] + 4)) { ok(false, s.id + ' lies in its district plot'); break; } }
const tent = AF.pad('AF01', 'P'), top = AF.pad(12, 'N'); ok(tent && tent.ix === 15 && tent.z === 0 && top && top.z === 246, 'the survey tent (01 P, sea level) and the crown (12 N, 246 m)');
ok(AF.m(21) === 10.5 && AF.M(10.5) === 21, 'units: an arena of 21 m is 10.5 tiles');
/* the graph */
const G = AF.graph(); ok(G.nodes.length === 192, '192 pads'); const kinds = {}; G.edges.forEach(e => { kinds[e.kind] = (kinds[e.kind] || 0) + 1; });
ok(kinds.jump === 36 && kinds.traverse === 36 && kinds.passage === 23 && kinds.walk === G.edges.length - 95, `edges: ${JSON.stringify(kinds)}`);
let all = true; for (let i = 0; i < 192; i++) if (!AF.route(tent.ix, i)) all = false; ok(all, 'every pad reachable on foot from the survey tent');
const r = AF.route(tent.ix, top.ix), back = AF.route(top.ix, tent.ix); ok(r && back && Math.abs(r.len - back.len) < 1e-6, 'routes are the same length both ways'); ok(r.nodes[0] === tent.ix && r.nodes[r.nodes.length - 1] === top.ix && r.edges.length === r.nodes.length - 1, 'route shape');
ok(r.len > 500 && r.len < 2000, `tent to crown on foot: ${r.len.toFixed(1)} tiles (${(r.len / 4.3).toFixed(0)} s at the pet's 4.3 tiles/s)`);
const any = AF.route(tent.ix, top.ix, { kinds: { walk: 1, passage: 1, jump: 1, traverse: 1 } }); ok(any.len <= r.len + 1e-9, 'shortcuts never lengthen a route');
/* the reproducible hunt's path (the brief): 01 M -> 01 D -> Lily Beck -> 05 H -> 05 M */
{ const a = AF.pad(1, 'M').ix, b = AF.pad(5, 'M').ix, q = AF.route(a, b); ok(q.edges.some(e => e.ref === 'AFP04') && q.nodes.includes(AF.pad(1, 'D').ix) && q.nodes.includes(AF.pad(5, 'H').ix), 'Thornwake 01 M to 05 M runs through D, Lily Beck and H'); }
ok(AF.route(0, 999) === null, 'a route to nowhere is null');
/* events */
let got = 0; const off = AF.on('af:test', (a, b) => { got += a + b; }); AF.on('af:test', () => { throw new Error('boom'); }); ok(AF.emit('af:test', 2, 3) === 1 && got === 5, 'emit reaches listeners, a throwing one is skipped'); AF.emit('af:test', 1, 1); ok(warns.length === 1, 'a throwing listener is reported once'); off(); AF.emit('af:test', 9, 9); ok(got === 7, 'off() stops a listener'); ok(AF.emit('af:none') === 0, 'no listeners');
/* modules */
let threw = false; try { AF.mod('nonsense', () => ({})); } catch (e) { threw = true; } ok(threw, 'an unknown module name is refused');
AF.mod('hunt', (X, made) => ({ sawWorld: !!made.world, x: X.tag })); AF.mod('world', X => ({ w: 1 })); const made = AF.make({ tag: 7 }); ok(made.world.w === 1 && made.hunt.sawWorld && made.hunt.x === 7 && !made.economy && AF.has('hunt') && !AF.has('economy'), 'modules are made in AF.ORDER, missing ones are absent');
/* the save sub-tree */
AF.save.reg('eco', { init: () => ({ n: 0 }), clean: o => ({ n: Math.max(0, Math.floor(+o.n || 0)) }) }); AF.save.reg('hunt', { init: () => ({ serial: 0 }), clean: () => { throw new Error('bad'); } });
ok(JSON.stringify(AF.save.fresh()) === '{"v":1,"eco":{"n":0},"hunt":{"serial":0}}', 'a fresh sub-tree'); ok(JSON.stringify(AF.save.clean({ eco: { n: 4.7 }, junk: 1, hunt: { serial: 9 } })) === '{"v":1,"eco":{"n":4},"hunt":{"serial":0}}', 'clean keeps what its branches accept, drops the rest, and a branch that throws starts fresh');
ok(JSON.stringify(AF.save.clean(null)) === JSON.stringify(AF.save.fresh()), 'an old save without the region gets a fresh sub-tree');
/* the clock never runs backwards */
let t = 1000; AF.clock.bind(() => t); ok(AF.clock.now() === 1000, 'clock reads'); t = 400; ok(AF.clock.now() === 1000, 'a clock set back is held'); t = 1500; ok(AF.clock.now() === 1500, 'and goes on');
/* dice */
const d1 = AF.dice(42), a = [d1.next(), d1.next(), d1.next()], keep = d1.s, b = [d1.next(), d1.next()], d2 = AF.dice(keep, true); ok(d2.next() === b[0] && d2.next() === b[1], 'dice resume from a saved state'); ok(AF.dice(42).next() === a[0] && AF.dice(43).next() !== a[0], 'dice are seeded'); ok(a.every(v => v >= 0 && v < 1), 'dice in [0, 1)');
/* the reserved id blocks do not overlap */
for (const k of ['mat', 'fx']) { const B = Object.values(AF.IDS[k]).sort((p, q) => p[0] - q[0]); ok(B.every((v, i) => v[0] <= v[1] && (!i || B[i - 1][1] < v[0])), k + ' blocks disjoint'); }
console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest core passed.');
