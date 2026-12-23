// (AF-hunt) Ancient Forest: the brief's REPRODUCIBLE HUNT TEST, to the letter, and its four replays. Node only:
//   node tests/_forest-hunt-repro.js
//   "Place Thornwake at 01, Nacrecoil at 05 and Orivane at 11. Damage Thornwake to 64% and force the occupied-neighbour
//    branch. Its prints lead from M to D in 01, along Lily Beck into 05 H and up to M. Allow the player to tip the score
//    against Nacrecoil. With 04 free, send the defeated river dragon through 05 A to 04 F, leaving aqua scales under the
//    ochre trail. Check all three IDs, old and new HP, references, map filters and ordinary spawn holds. Replay with the
//    player absent, a save halfway up the trail, a fatal strike and a third contender trying to enter."
// The director runs here without bodies (the distant simulation: the same state machine the game runs); the "player" is
// the calls a body adapter would make: damage, staggers, and where the pet stands.
const { load, rig, invariants } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 60) console.log('FAIL', msg); } };
const L = load(), AF = L.AF, D = L.AF_DATA, HUNT = L.AF_HUNT, C = HUNT.C, T = HUNT.topo(), G = AF.graph();
const M = d => (d - 1) * 16 + 12, FAR = 1e12, T0 = 5000000, SEED = 9, key = v => G.nodes[v].key;
const PLACE = [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }];
const WAY_T = 'AF01:M>AF01:O>AF01:E>AF01:D>AF05:H>AF05:M', WAY_N = 'AF05:M>AF05:N>AF05:A>AF04:F>AF04:L>AF04:N>AF04:M';
const habKeys = (d, pad) => T.sub[(d - 1) * 16 + 'ABCDEFGHIJKLMNOP'.indexOf(pad)].map(h => T.habs[h].h.id);

/* one telling of the hunt. o.absent: the player hits once and goes away; o.reloadAt: save, parse and reload there;
   o.kill: { id, at } a fatal strike; o.third: Orivane is sent at 05 so as to reach its last gate 5 s into the contest */
function hunt(o) {
  o = o || {}; const R = rig({ L, t0: T0 }); R.ids = R.H.force({ seed: SEED, place: PLACE }).ids; const [tw, nc, ov] = R.ids; R.tw = tw; R.nc = nc; R.ov = ov;
  R.snap0 = { ids: R.ids.slice(), hp: R.H.roster().map(a => a.hp), holds: R.H.holds().map(h => h.key).sort(), cards: ['Shorelines', 'Lower Forest', 'High Forest', 'All'].map(b => R.H.cards({ band: b }).map(c => c.key).join()) };
  const acts = [], at = (t, fn) => acts.push({ t, fn }), bad2 = [];
  let t = T0, third = 0;
  if (o.third) {   /* Orivane sets out first, by the bypass through 06; Thornwake is struck when that puts Orivane at 06 J five seconds into the contest */
    const R0 = rig({ L, t0: T0 }); R0.H.force({ seed: SEED, place: PLACE }); R0.H.force({ send: { id: ov, to: 5, by: [6], kind: 'flee' } }); const r0 = R0.H.state().act[2].r, pl0 = HUNT.plan(r0); let g = 0; for (let i = 0; i < pl0.legs.length; i++) if (pl0.legs[i].pass) g = i;
    third = pl0.nodeT[g] * 1000; R.H.force({ send: { id: ov, to: 5, by: [6], kind: 'flee' } }); R.thirdGate = r0.n[g];
  }
  /* the strike: the player stands by the Shell Ring and takes Thornwake to 64% */
  const m1 = G.nodes[M(1)], strikeAt = o.third ? T0 + third - 5000 - 47003.74115267955 : T0;
  at(strikeAt, () => { R.H.look({ d: 1, x: m1.x + 4, y: m1.y, fl: 0 }); R.H.force({ clash: true, exit: 4 }); R.hit = R.H.damage(tw, 360); const r = R.H.state().act.find(a => a.id === tw).r; R.arriveAt = r.t0 + HUNT.plan(r).dur * 1000;
    if (o.absent) { at(strikeAt + 100, () => R.H.look(null)); return; }
    /* the player follows the prints and is in the arena for the contest */
    for (let q = strikeAt + 500; q < R.arriveAt + 16000; q += 500) at(q, () => { const a = R.H.actor(tw); if (!a) return; const p = R.H.pos(tw); R.H.look({ d: a.d, x: p.x - 5 * Math.cos(p.a), y: p.y - 5 * Math.sin(p.a), fl: p.fl }); });
    /* ... and tips the score: two staggers on the river dragon and a blow of its own */
    const inIt = fn => () => { if (R.H.clash()) fn(); };
    at(R.arriveAt + 3000, inIt(() => R.H.stagger(nc, { by: 'player' }))); at(R.arriveAt + 6000, inIt(() => R.H.stagger(nc, { by: 'player' }))); at(R.arriveAt + 7000, inIt(() => { R.H.damage(nc, 50); }));
    acts.sort((p, q) => p.t - q.t);
  });
  const end = T0 + (o.runFor || 200000) + (o.third ? third : 0); let done = 0;
  for (; t <= end; t += 100) {
    R.set(t);
    if (o.reloadAt && !R.reloaded && t >= o.reloadAt(R)) { R.saved = R.reload(); R.reloaded = t; if (!R.H.clash() && !R.events('af:hunt:clash:end').length) R.H.force({ exit: 4 }); }   // (a script's one-shot orders are the test's, not the save's)
    R.H.tick();
    if (o.kill && !R.killRes && R.arriveAt && t >= o.kill.at(R)) { R.killPos = R.H.pos(o.kill.id(R)); R.killRes = R.H.damage(o.kill.id(R), 99999); }
    for (;;) { let i = -1; for (let j = 0; j < acts.length; j++) if (!acts[j].done && acts[j].t <= t && (i < 0 || acts[j].t < acts[i].t)) i = j; if (i < 0) break; acts[i].done = 1; acts[i].fn(); done++; }
    if (o.each) o.each(R, t);
    if ((t - T0) % 1000 === 0) { const b = invariants(R); if (b.length) bad2.push(`${t - T0}: ${b[0]}`); }
  }
  R.bad = bad2; return R;
}

/* ================= the hunt ================= */
const R = hunt(), [tw, nc, ov] = R.ids, ev = name => R.events('af:hunt:' + name);
ok(R.bad.length === 0, 'invariants every second: ' + R.bad.slice(0, 2).join(' | '));
/* placed */
ok(R.snap0.ids.every(Boolean) && R.snap0.hp.join() === '1000,1000,1000' && R.snap0.cards.join(' | ') === 'thornwake | nacrecoil | orivane | thornwake,nacrecoil,orivane', 'placed: Thornwake at 01 (Shorelines), Nacrecoil at 05 (Lower Forest), Orivane at 11 (High Forest)');
ok(R.snap0.holds.join() === habKeys(1, 'M').concat(habKeys(5, 'M'), habKeys(11, 'M')).sort().join(), `the packs round the three arenas stand away (${R.snap0.holds.join(', ')})`);
/* the strike and the forced branch */
const fl = ev('flee')[0];
ok(R.hit.flee && R.hit.hp === 640 && fl.id === tw && fl.hp === 640 && fl.th.join() === '65' && fl.clash === true && fl.to === 5 && fl.other === nc && fl.gate === 'D' && fl.from === 1, 'Thornwake at 64%: it flees through gate D, by the forced occupied-neighbour branch, for Nacrecoil\'s arena');
/* the prints */
const cl = ev('clash:start')[0], endC = ev('clash:end')[0], yl = ev('yield')[0];
{
  /* the trail is asked for while it still exists: the run is replayed to the moment of the contest */
  const Q = hunt({ runFor: 60000 }), rec = Q.H.trails.get(Q.events('af:hunt:flee')[0].trail), pts = Q.H.trails.points(rec, { now: Q.now() }), prints = pts.filter(p => p.k === 0), gates = pts.filter(p => p.k === 1), pl = HUNT.plan({ n: rec.nodes, off: 0, v: rec.v, w: rec.w });
  ok(rec.nodes.map(key).join('>') === WAY_T, 'its prints lead from M by O and E to D in 01, along Lily Beck into 05 H and up to M');
  const inD = (p, d) => { const z = D.districts[d - 1].plot; return p.x >= z[0] && p.x <= z[0] + z[2] && p.y >= z[1] && p.y <= z[1] + z[3]; };
  const seg = p => (p.s <= pl.nodeS[3] ? '01' : p.s < pl.nodeS[4] ? 'beck' : '05'), n01 = prints.filter(p => seg(p) === '01').length, nB = prints.filter(p => seg(p) === 'beck').length, n05 = prints.filter(p => seg(p) === '05').length;
  ok(prints.length === 107 && n01 === 43 && nB === 48 && n05 === 16 && prints.filter(p => seg(p) === '01').every(p => inD(p, 1)) && prints.filter(p => seg(p) === '05').every(p => inD(p, 5)), `107 ochre hoof prints, one every 4 m: ${n01} in 01, ${nB} along Lily Beck, ${n05} in 05`);
  ok(gates.length === 4 && gates.map(g => key(g.node) + (g.side < 0 ? '-' : '+')).join(' ') === 'AF01:D- AF01:D+ AF05:H- AF05:H+', 'a print on each side of both gates');
  ok(pts.filter(p => p.k === 2).map(p => key(p.node)).join() === 'AF01:M,AF01:O,AF01:E,AF01:D,AF05:H', 'an arrow at each decision');
  ok(Q.H.trails.list(Q.now())[0].style.name === 'Ochre split hooves dotted with moss' && rec.endAt === Q.arriveAt, 'ochre split hooves, complete at the arena');
}
/* the contest */
ok(cl && cl.t === R.arriveAt && cl.id === tw && cl.other === nc && cl.d === 5 && cl.exit === 4, 'Thornwake reaches 05 M: the contest starts, 05 locked, 04 kept as the way out');
const x = ev('cross').filter(q => q.id === tw); ok(x.length === 1 && x[0].from === 1 && x[0].to === 5 && x[0].passage === 'AFP04', 'one crossing: Lily Beck, 01 to 05');
const sc = ev('clash:score'), exs = ev('clash:exchange');
ok(sc.length === 2 && sc.every(s => s.id === tw && s.other === nc && s.by === 'player'), 'the player staggers Nacrecoil twice: two points to Thornwake');
ok(endC.how === 'score' && endC.winner === tw && endC.loser === nc && endC.score.join(':') === '4:3', `the player tips the score against Nacrecoil: ${endC.score.join(' : ')}`);
/* the yield */
ok(yl && yl.id === nc && yl.from === 5 && yl.to === 4 && yl.gate === 'A', 'the defeated river dragon leaves by 05 A for 04');
{
  const Q = hunt({ runFor: 100000 }), recs = Q.H.state().tr, y = recs.find(q => q.k === 'yield'), f = recs.find(q => q.k === 'flee'), li = Q.H.trails.list(Q.now());
  ok(y && y.a === Q.nc && y.nodes.map(key).join('>') === WAY_N, 'through 05 A to 04 F and on to the arena of 04');
  ok(li.length === 2 && li[0].kind === 'yield' && li[0].style.name === 'Aqua scale fans with floating pearls' && li[1].kind === 'flee' && li[1].style.key === 'hoof' && li[0].layer < li[1].layer, 'aqua scales under the ochre trail');
  const my = G.nodes[M(5)], both = li.map(q => Q.H.trails.points(q.id, { now: Q.now(), box: [my.x - 3, my.y - 3, my.x + 3, my.y + 3] }).length); ok(both[0] >= 1 && both[1] >= 1 && y.id !== f.id, 'both trails lie in the arena of 05, each its own');
  ok(Q.H.trails.points(y.id, { now: Q.now() }).filter(p => p.k === 1).map(g => key(g.node)).join() === 'AF05:A,AF05:A,AF04:F,AF04:F', 'and the scales mark both sides of 05 A and 04 F');
}
const xN = ev('cross').filter(q => q.id === nc), entN = ev('enter').filter(q => q.id === nc)[0];
ok(xN.length === 1 && xN[0].from === 5 && xN[0].to === 4 && xN[0].passage === 'AFP08' && entN && entN.to === 4 && entN.state === 'hiding', 'one crossing (Firefly Rise), and it arrives in 04');
/* all three ids */
ok(R.H.roster().map(a => a.id).join() === R.snap0.ids.join() && ev('spawn').length === 0 && ev('dead').length === 0 && new Set(R.log.filter(e => e[1].id).map(e => e[1].id)).size === 3, 'all three ids: the same three actors throughout, nobody made, nobody lost');
ok(R.H.roster().map(a => a.serial).join() === '1,2,3', 'serials 1, 2, 3');
/* old and new HP */
const lost = id => exs.filter(e => e.other === id).reduce((s, e) => s + e.dmg, 0), A = R.H.actor(tw), B = R.H.actor(nc), O = R.H.actor(ov);
ok(A.hp === 640 - lost(tw) && lost(tw) <= 120 && cl.t > T0 && ev('hit').filter(h => h.id === tw).length === 1, `Thornwake: 1000, 640 after the player, 640 through the whole flight, ${A.hp} after ${lost(tw)} from its rival`);
ok(B.hp === 1000 - 50 - lost(nc) && lost(nc) <= 120, `Nacrecoil: 1000, less the player's 50 and ${lost(nc)} from its rival: ${B.hp}`);
ok(O.hp === 1000 && O.state === 'patrol' && O.at === 11, 'Orivane: 1000, untouched at 11');
ok(exs.every(e => e.dmg <= 40 && e.hp >= 1), 'no rival blow over 4%');
ok(A.used.join() === '65' && A.queued.length === 0 && B.used.length === 0 && ev('threshold').length === 1, 'thresholds: Thornwake has spent 65, nothing else was spent');
/* references */
ok(R.H.at(1) === null && R.H.free(1) && R.H.at(5).id === tw && R.H.at(4).id === nc && R.H.at(11).id === ov && R.H.all(5).length === 1, 'references: 01 free, 05 Thornwake\'s, 04 Nacrecoil\'s, 11 Orivane\'s');
ok(R.H.clash() === null && R.H.reservations().length === 0 && R.H.roster().every(a => !a.clash && !a.pair && !a.to && !a.route), 'no contest, no reservation, no pairing, no route left over');
const S = R.H.state(); ok(S.cool.length === 2 && S.cool.every(c => c[1] === endC.t + 90000) && S.paid.length === 0 && S.dead.length === 0 && S.slots.every(s => s.a), 'both contestants barred for 90 s; nothing paid; three slots held');
ok(A.exposedUntil === endC.t + 2500 && A.state === 'patrol' && B.state === 'hiding' && B.lockUntil === endC.t + 20000, 'the winner was exposed for 2.5 s; the loser hides in 04');
/* map filters */
const band = b => R.H.cards({ band: b }).map(c => c.key).join();
ok(band('Shorelines') === '' && band('Lower Forest') === 'thornwake,nacrecoil' && band('High Forest') === 'orivane' && band('All') === 'thornwake,nacrecoil,orivane' && R.H.cards().length === 3, 'map filters now: Shorelines none, Lower Forest Thornwake and Nacrecoil, High Forest Orivane');
const cT = R.H.cards().find(c => c.id === tw), cN = R.H.cards().find(c => c.id === nc);
ok(cT.shown === 'arena' && cT.arena.d === 5 && cT.exact && cN.shown === 'search' && cN.glow.d === 4 && !cN.exact && cN.arena === null, 'Thornwake\'s card shows its confirmed arena; Nacrecoil\'s a search glow over 04, not its perch');
{
  const seen = { flightBand: new Set(), clashGlyph: false, trailHead: false };
  hunt({ runFor: 120000, each: (Q, t) => { if (t % 500) return; const c = Q.H.cards().find(q => q.id === Q.tw); if (!c) return; if (c.state === 'fleeing') { seen.flightBand.add(c.band + ':' + c.district); if (c.shown === 'trail' && c.head && c.arena === null) seen.trailHead = true; } if (c.shown === 'clash' && c.with === Q.nc && Q.H.cards().find(q => q.id === Q.nc).with === Q.tw) seen.clashGlyph = true; } });
  ok([...seen.flightBand].join() === 'Shorelines:1,Lower Forest:5' && seen.trailHead, 'in flight its card is a moving trail head, filed under Shorelines until the seam and Lower Forest after it');
  ok(seen.clashGlyph, 'in the contest the two cards point at each other (the crown glyph joins them)');
}
/* ordinary spawn holds */
const holdsOn = k => ev('hold').filter(h => h.key === k && h.on), holdsOff = k => ev('hold').filter(h => h.key === k && !h.on);
const leave1 = ev('leave').find(q => q.id === tw);
ok(habKeys(1, 'M').every(k => holdsOn(k).length === 1 && holdsOn(k)[0].t === T0 && holdsOff(k).length === 1 && holdsOff(k)[0].t >= leave1.t + 15000 && holdsOff(k)[0].t <= leave1.t + 17000), '01: the Shell Ring\'s packs come home 15 s (and 17 s) after Thornwake left');
ok(['AF01-E', 'AF01-D'].every(k => holdsOn(k).length === 1 && holdsOn(k)[0].transit && holdsOff(k).length === 1 && holdsOff(k)[0].t > holdsOn(k)[0].t + 15000), 'the packs on its road (E, D) stepped aside as it came and returned 15 s after it had passed');
ok(habKeys(5, 'M').every(k => holdsOn(k).length === 1 && holdsOn(k)[0].t === T0 && holdsOff(k).length === 0 && R.H.held(T.habs.find(h => h.h.id === k).h.ix)), '05: the arena\'s packs were away before, during and after: never told twice, never back while a boss stands there');
const arrN = ev('arrive').find(q => q.id === nc);
ok(habKeys(4, 'M').every(k => holdsOn(k).length === 1 && holdsOn(k)[0].t === arrN.t && holdsOn(k)[0].delay < 2000 && holdsOff(k).length === 0) && arrN.at - arrN.t === 5000 && arrN.gate === 'F' && entN.t === arrN.at, '04: its packs are sent away 5 s before Nacrecoil walks in through F, staggered inside 2 s');
ok(R.pop.evacCalls.map(c => c.d + ':' + c.by).join() === `5:${tw},4:${nc}` && R.pop.resumeCalls.some(c => c.d === 1), 'the population module heard: evacuate 05 (Thornwake), evacuate 04 (Nacrecoil), resume 01');
ok(R.pop.packs.every(k => (k.state === 'away') === R.H.held(k.hab)) && R.pop.census().total === 880 && !R.pop.bad, 'every pack is where the holds say; 880 slots, each counted once');
const dis = R.H.displaced(); ok(dis.length >= 2 && dis.every(q => q.elsewhere.length > 0), `displaced now: ${dis.map(q => q.name + ' (also at ' + q.elsewhere[0].key + ')').join(', ')}`);
ok(ev('arrive').filter(q => q.id === tw)[0].at === cl.t && ev('arrive').filter(q => q.id === tw)[0].clash === true && ev('arrive').filter(q => q.id === tw)[0].gate === 'H', '05 was warned 5 s before Thornwake came in by H');

/* ================= replay 1: the player absent ================= */
{
  const Q = hunt({ absent: true }), e = Q.events('af:hunt:clash:end')[0], y = Q.events('af:hunt:yield')[0], cs = Q.events('af:hunt:clash:cast'), xs = Q.events('af:hunt:clash:exchange');
  ok(Q.bad.length === 0, 'absent: invariants ' + Q.bad.slice(0, 2).join(' | '));
  ok(JSON.stringify(cs.map(c => [c.t, c.key, c.id, c.move])) === JSON.stringify(ev('clash:cast').map(c => [c.t, c.key, c.id, c.move])), 'absent: the same serialised schedule, cast for cast, as when the player watched');
  ok(JSON.stringify(xs.map(c => [c.key, c.landed, c.stagger, c.dmg])) === JSON.stringify(exs.map(c => [c.key, c.landed, c.stagger, c.dmg])) && xs.length === 6 && new Set(xs.map(c => c.key)).size === 6, 'the same blows land, each resolved once');
  ok(e.score.join(':') === '2:3' && e.winner === Q.nc && e.loser === Q.tw && Q.events('af:hunt:clash:score').length === 0, 'without the player Nacrecoil wins 3 : 2 (so the player\'s two staggers were what tipped it)');
  ok(y.id === Q.tw && y.to === 4 && Q.H.at(4).id === Q.tw && Q.H.at(5).id === Q.nc && Q.H.free(1), 'so Thornwake is the one that yields, to 04; Nacrecoil keeps 05');
  ok(Q.H.actor(Q.tw).hp === 640 - xs.filter(c => c.other === Q.tw).reduce((s, c) => s + c.dmg, 0) && Q.H.actor(Q.nc).hp === 1000 - xs.filter(c => c.other === Q.nc).reduce((s, c) => s + c.dmg, 0), 'HP: only what was dealt, once');
  ok(Q.H.roster().map(a => a.id).join() === Q.ids.join() && Q.events('af:hunt:dead').length === 0 && Q.H.reservations().length === 0, 'the same three ids; nothing left reserved');
  /* one tick for the whole hunt (nobody near at all) gives the same forest as 2,000 ticks */
  const P = rig({ L, t0: T0 }); P.H.force({ seed: SEED, place: PLACE }); P.H.force({ clash: true, exit: 4 }); P.H.look({ d: 1, x: G.nodes[M(1)].x + 4, y: G.nodes[M(1)].y, fl: 0 }); P.H.damage(P.H.roster()[0].id, 360); P.set(T0 + 100); P.H.tick(); P.H.look(null); P.set(T0 + 200000); P.H.tick();
  ok(JSON.stringify(P.H.state()) === JSON.stringify(Q.H.state()), 'ticked once after 200 s instead of 2,000 times: the same state to the byte');
}

/* ================= replay 2: a save halfway up the trail ================= */
{
  const main = JSON.stringify(R.H.state()), mainLog = JSON.stringify(R.log);
  for (const [name, when] of [['halfway along the route', Q => Q.arriveAt ? T0 + (Q.arriveAt - T0) / 2 : Infinity], ['halfway up Lily Beck, on the seam', Q => (Q.arriveAt ? ev('cross')[0].t : Infinity)], ['during the retreat call', () => T0 + 700], ['in the contest', Q => (Q.arriveAt ? Q.arriveAt + 6500 : Infinity)], ['as the loser leaves', Q => (Q.arriveAt ? Q.arriveAt + 20000 : Infinity)]]) {
    const Q = hunt({ reloadAt: when }); ok(Q.reloaded > T0 && Q.bad.length === 0, `save ${name}: reloaded at ${((Q.reloaded - T0) / 1000).toFixed(1)} s`);
    ok(JSON.stringify(Q.H.state()) === main, `save ${name}: the reloaded forest ends in the same state, byte for byte`);
    ok(JSON.stringify(Q.log) === mainLog, `save ${name}: and the same events happened, in the same order at the same times`);
    if (name.startsWith('halfway along')) { const sv = JSON.parse(Q.saved), a = sv.act[0]; ok(a.id === Q.tw && a.st === 'fleeing' && a.hp === 640 && a.to === 5 && a.pair === Q.nc && a.used.join() === '1,0' && a.r && a.r.n.length === 6 && a.r.tr && sv.tr.length === 1 && sv.tr[0].a === Q.tw && typeof sv.rs === 'number', `the save holds the flight: id, HP 640, destination 05, the pairing, the route, the spent gate, the trail, the dice (${Q.saved.length} bytes)`); }
  }
}

/* ================= replay 3: a fatal strike ================= */
{
  /* on the road, halfway along Lily Beck */
  const Q = hunt({ kill: { id: q => q.tw, at: q => ev('cross')[0].t + 3000 } }), d = Q.events('af:hunt:dead');
  ok(Q.bad.length === 0, 'fatal strike on the road: invariants ' + Q.bad.slice(0, 2).join(' | '));
  ok(Q.killRes.dead && d.length === 1 && d[0].id === Q.tw && d[0].reward === true && d[0].rk === 'afh:' + Q.tw && d[0].trophy === 'Heartwood plate' && d[0].ref === 'AFP04' && d[0].x === Q.killPos.x && d[0].y === Q.killPos.y, 'Thornwake dies on Lily Beck: the single defeat reward is granted there');
  ok(Q.events('af:hunt:clash:start').length === 0 && Q.events('af:hunt:yield').length === 0 && Q.H.actor(Q.nc).hp === 1000 && Q.H.at(5).id === Q.nc && Q.H.actor(Q.nc).pair === null, 'no contest ever starts: Nacrecoil is unpaired and unharmed in 05');
  ok(Q.events('af:hunt:arrive').filter(a => a.id === Q.tw).length === 0, '05 was never told it was coming (it died before the 5 s signal)');
  const sp = Q.events('af:hunt:spawn'); ok(sp.length === 1 && sp[0].t === d[0].replaceAt && sp[0].t - d[0].t >= 120000 && sp[0].t - d[0].t <= 180000 && sp[0].id !== Q.tw && sp[0].serial === 4 && Q.H.roster().length === 3, `its slot is refilled ${((sp[0].t - d[0].t) / 1000).toFixed(0)} s later by a new actor (${sp[0].id})`);
  ok(Q.H.state().paid.join() === 'afh:' + Q.tw && Q.H.state().dead.join() === Q.tw, 'one reward key recorded');
  /* in the contest: the dragon is slain as it wins or loses, it does not matter */
  const Q2 = hunt({ kill: { id: q => q.nc, at: q => q.arriveAt + 9000 } }), d2 = Q2.events('af:hunt:dead'), e2 = Q2.events('af:hunt:clash:end')[0];
  ok(Q2.bad.length === 0 && d2.length === 1 && d2[0].id === Q2.nc && d2[0].trophy === 'Tide pearl' && e2.how === 'kill' && e2.dead === Q2.nc && Q2.events('af:hunt:yield').length === 0, 'Nacrecoil slain in the contest: paid as a kill, the contest ends, nobody yields');
  ok(Q2.H.at(5).id === Q2.tw && Q2.H.actor(Q2.tw).hp === 640 - Q2.events('af:hunt:clash:exchange').filter(c => c.other === Q2.tw).reduce((s, c) => s + c.dmg, 0) && Q2.events('af:hunt:clash:exchange').every(c => c.t <= d2[0].t), 'Thornwake keeps 05 with the HP it had; no exchange after the death');
  ok(!Q2.log.some(e => e[1].t > d2[0].t && (e[1].id === Q2.nc || e[1].other === Q2.nc)), 'and the dead dragon is never heard of again');
}

/* ================= replay 4: a third contender tries to enter ================= */
{
  const Q = hunt({ third: true }), rp = Q.events('af:hunt:repath').filter(p => p.id === Q.ov), c = Q.events('af:hunt:clash:start')[0], e = Q.events('af:hunt:clash:end')[0];
  ok(Q.bad.length === 0, 'third contender: invariants ' + Q.bad.slice(0, 2).join(' | '));
  ok(rp.length === 1 && rp[0].why === 'contest' && rp[0].t > c.t && rp[0].t < e.t && rp[0].at === Q.thirdGate && key(rp[0].at) === 'AF06:J' && rp[0].from === 5, `Orivane reaches 06 J ${((rp[0].t - c.t) / 1000).toFixed(1)} s into the contest and is turned away`);
  ok(rp[0].to !== 5 && rp[0].to !== 4 && Q.H.at(rp[0].to) && Q.H.at(rp[0].to).id === Q.ov, `it repaths to a free arena (${rp[0].to}), not the contested one and not the loser's corridor, and settles there`);
  ok(Q.events('af:hunt:cross').filter(p => p.id === Q.ov).every(p => p.to !== 5) && !Q.events('af:hunt:enter').some(p => p.id === Q.ov && p.to === 5), 'it never set foot in 05');
  ok(e && e.how !== 'kill' && Q.events('af:hunt:clash:exchange').length === 6 && Q.events('af:hunt:yield').length === 1 && Q.events('af:hunt:yield')[0].to === 4 && Q.H.at(4) && Q.H.at(4).id === e.loser, 'the contest went on between the two, undisturbed: six blows, one loser, out to 04');
  ok(Q.H.roster().map(a => a.id).sort().join() === Q.ids.slice().sort().join() && Q.H.roster().find(a => a.id === Q.ov).hp === 1000, 'three ids, Orivane unhurt');
  let three = false; hunt({ third: true, each: q => { if (q.H.all(5).length > 2) three = true; } }); ok(!three, 'at no moment were there three in the arena');
}

console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt: the reproducible hunt and its four replays passed.');
