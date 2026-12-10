// (v484 XI) CATH_PASSAGE's rules, without a browser: the pairings, a gate's partner, lanes, routes and their impacts, the solver, the
// pedestals' channel (stand still: one step; leaving runs it down; locked refuses), the beam's flight.   usage: node tests/_xi-passage.js
const fs = require('fs'), path = require('path');
const src = fs.readFileSync(path.join(__dirname, '../src/js/20zzl0-cath-passage.js'), 'utf8');
const CATH_PASSAGE = new Function('self', 'performance', src + '\nreturn CATH_PASSAGE;')({}, { now: () => Date.now() });
let fails = 0; const ok = (c, s) => { if (!c) { fails++; console.log('FAIL', s); } else console.log('ok  ', s); };
const C = { x: 28, y: 28 }, P = CATH_PASSAGE.make({ C, R: 18, pedestals: [{ x: 22, y: 35.5, dir: 1 }, { x: 34, y: 35.5, dir: -1 }] });
ok(P.gates.length === 4 && P.gates.map(g => g.id).join('') === 'NESW', 'four gates N E S W');
ok(Math.abs(P.gate('N').y - (28 - 17.2)) < 1e-9 && Math.abs(P.gate('N').a - Math.PI / 2) < 1e-9, 'N on the north rim, facing south into the court');
for (let p = 0; p < 3; p++) { P.setPair(p); ok(P.gates.every(g => P.partner(P.partner(g.id)) === g.id && P.partner(g.id) !== g.id), 'pairing ' + p + ' pairs every gate with another, both ways'); }
P.setPair(0); ok(P.partner('N') === 'S' && P.partner('E') === 'W', 'pairing 0: opposite gates');
P.setPair(1); ok(P.partner('N') === 'E' && P.partner('S') === 'W', 'pairing 1: N-E, S-W');
P.setPair(2); ok(P.partner('N') === 'W' && P.partner('E') === 'S', 'pairing 2: N-W, E-S');
ok(new Set([0, 1, 2].map(p => P.partner('E', p))).size === 3, "an entry's exit takes each of the other three gates over the three pairings");
P.setPair(0); const L = P.lane('W'); ok(L.shape === 'line' && Math.abs(L.a) < 1e-9 && Math.abs(L.len - (17.2 + 18)) < 1e-6 && L.w === 5, 'the lane from W runs east to the far rim');
// a route: a beam from the middle into E leaves by its partner along the partner's facing
const src0 = { x: 28, y: 30 }, plate = { key: 'plate', x: 28, y: 24, r: 1.4 }, body = { key: 'body', x: 28, y: 27, r: 1.0 };
let r = P.route(src0, 'E', [plate], { want: 'plate' }); ok(r.exit === 'W' && r.impact.key === null && !r.hit && Math.abs(r.impact.x - 46) < 1e-6, 'pairing 0: out of W, misses the plate, ends at the far rim');
r = P.route(src0, 'E', [plate], { want: 'plate', pair: 1 }); ok(r.exit === 'N' && r.hit && Math.abs(r.impact.y - (24 - 1.4)) < 1e-6, 'pairing 1: out of N, lands on the plate (its near edge)');
r = P.route(src0, 'E', [plate, body], { want: 'plate', pair: 2 }); ok(r.exit === 'S' && r.impact.key === 'body' && !r.hit, 'pairing 2: out of S, the body is in the way of the plate: no hit');
ok(P.solve(src0, 'E', [plate, body], 'plate') === 1, 'solve: only pairing 1 returns the beam into the plate');
ok(P.solve(src0, 'E', [{ key: 'far', x: 40, y: 40, r: 1 }], 'far') === -1, 'solve: -1 when no pairing reaches the target');
r = P.route(src0, 'E', [plate], { aim: { x: 28, y: 24 }, pair: 2, want: 'plate' }); ok(r.hit, 'an aimed exit (toward a point) lands on its target');
// the pedestals
const me = { x: 22, y: 36.6, vx: 0, vy: 0, r: 0.4 }; let turned = 0; P.onTurn = () => turned++;
P.setPair(0); P.armed = false; for (let i = 0; i < 60; i++) P.update(1 / 30, me); ok(P.pair === 0 && turned === 0, 'an unarmed pedestal does nothing');
P.armed = true; for (let i = 0; i < 20; i++) P.update(1 / 30, me); ok(P.pair === 0 && P.peds[0].ch > 0.5 && P.busy(), 'standing still beside it: the channel fills (busy)');
for (let i = 0; i < 4; i++) P.update(1 / 30, me); ok(P.pair === 1 && turned === 1, 'after 0.75 s the pairing steps +1 (once)');
for (let i = 0; i < 12; i++) P.update(1 / 30, me); ok(P.pair === 1, 'it settles before it may step again');
for (let i = 0; i < 45; i++) P.update(1 / 30, me); ok(P.pair === 2 && turned === 2, 'kept standing there: a second step after settling');
me.vx = 3; const ch0 = (() => { for (let i = 0; i < 36; i++) P.update(1 / 30, { x: 22, y: 36.6, vx: 0, vy: 0, r: 0.4 }); return P.peds[0].ch; })(); for (let i = 0; i < 8; i++) P.update(1 / 30, me); ok(ch0 > 0.2 && P.peds[0].ch < ch0 && P.pair === 2, 'moving runs the channel down');
P.locked = true; me.vx = 0; for (let i = 0; i < 90; i++) P.update(1 / 30, me); ok(P.pair === 2 && P.turn(1) === 2, 'locked: the links stay fixed');
P.locked = false; const me2 = { x: 34, y: 36.6, vx: 0, vy: 0, r: 0.4 }; for (let i = 0; i < 26; i++) P.update(1 / 30, me2); ok(P.pair === 1, 'the other pedestal steps the pairing back (-1)');
// previews mark the gates; the beam lands once
P.show('bell', { kind: 'beam', src: src0, entry: 'E', targets: [plate], want: 'plate', k: 0.5 }); P.update(1 / 30, null); ok(P.gate('E').mark === 'in' && P.gate(P.partner('E')).mark === 'out', 'a preview marks its entry and its exit');
P.hide('bell'); P.update(1 / 30, null); ok(!P.gate('E').mark, 'hidden: no marks');
let hits = 0; P.fire(P.route(src0, 'E', [plate], { want: 'plate' }), { dur: 0.4, onImpact: rt => { hits += rt.hit ? 1 : 0; } }); for (let i = 0; i < 40; i++) P.update(1 / 30, null); ok(hits === 1 && P.beams.length === 0, 'the fired beam lands once, then is gone');
console.log(fails ? fails + ' FAILED' : 'ALL OK'); process.exit(fails ? 1 : 0);
