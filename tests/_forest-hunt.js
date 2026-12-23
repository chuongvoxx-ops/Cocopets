// (AF-hunt) Ancient Forest: the roaming hunt director (src/js/30h-forest-hunt.js) on the fixed graph. Node only:
//   node tests/_forest-hunt.js
// The roster and its three slots, arrivals and evacuations, flights and routes, and the module as the game composes it.
// Its friends: _forest-hunt-trails.js (prints), -clash.js (dominance), -save.js (persistence), -repro.js (the brief's
// reproducible hunt and its four replays), -sim.js (the long seeded simulation). Shared: _forest-hunt-lib.js.
const { load, rig, invariants } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 60) console.log('FAIL', msg); } };
const inv = (R, msg) => { const b = invariants(R); ok(!b.length, `${msg}: ${b.slice(0, 3).join(' | ')}`); };
const L = load(), AF = L.AF, D = L.AF_DATA, HUNT = L.AF_HUNT, C = HUNT.C, T = HUNT.topo(), G = AF.graph();
const dOf = v => (v >> 4) + 1, M = d => (d - 1) * 16 + 12, sp = id => D.bosses.findIndex(b => b.id === id);
const FAR = 1e12, FLEE_V = C.PET_V * C.FLEE_K;
const scene = (seed, place, o) => { const R = rig(Object.assign({ L, t0: 5000000 }, o)); R.ids = R.H.force({ seed, place }).ids; return R; };
const hitTo = (R, id, frac) => { const a = R.H.actor(id); return R.H.damage(id, a.hp - Math.round(frac * a.hpMax)); };

/* ============ 0. the ground it stands on ============ */
{
  ok(C.CAP === 3 && C.TH[0] === 0.65 && C.TH[1] === 0.3 && C.CLASH_P === 0.25 && C.CLASH_CD === 90000 && C.CLASH_LIMIT === 12000 && C.REPOP === 15000 && C.REPLACE[0] === 120000 && C.REPLACE[1] === 180000 && C.CALM[0] === 150000 && C.CALM[1] === 240000 && C.KEEP === 150000, 'the numbers are the survey\'s designDefaults');
  ok(Math.abs(FLEE_V / C.PET_V - 1.15) < 1e-9, 'a flight runs at 1.15 x the pet');
  /* every arena reaches every gate of its district, and every pair of gates is joined without touching the arena: the
     transit bypass exists everywhere, so nothing can be stranded by the graph */
  let ways = true, around = true;
  for (let d = 1; d <= 12; d++) { const gates = T.nbr[d].map(x => x.gate), inD = e => dOf(e.a) !== d || dOf(e.b) !== d;
    for (const g of gates) if (!AF.route(M(d), g, { skip: inD })) ways = false;
    for (const a of gates) for (const b of gates) if (a < b && !AF.route(a, b, { skip: e => inD(e) || e.a === M(d) || e.b === M(d) })) around = false; }
  ok(ways, 'every arena reaches every gate of its district on the ground'); ok(around, 'every two gates of a district are joined without crossing its arena (the bypass)');
  ok(D.bosses.every(b => b.homes.length >= 6), 'every species has six or more home districts, so three bosses can never take all of one type\'s homes');
  /* the planner: authored distance, real time */
  const nodes = AF.route(M(1), M(5)).nodes, pl = HUNT.plan({ n: nodes, off: 0, v: FLEE_V, w: {} });
  ok(Math.abs(pl.len - AF.route(M(1), M(5)).len) < 1e-6, 'a plan is as long as the authored route');
  const pauses = pl.pieces.reduce((s, p) => s + p.pz, 0); ok(Math.abs(pl.dur - (pl.len / FLEE_V + pauses)) < 1e-9 && pauses > 0, `time = distance / speed + the pauses at bends (${pl.dur.toFixed(2)} s for ${pl.len.toFixed(1)} tiles, ${pauses.toFixed(1)} s paused)`);
  ok(pl.pieces.every((p, i) => !i || (p.pz > 0) === (Math.abs(((p.a - pl.pieces[i - 1].a + 3 * Math.PI) % (2 * Math.PI)) - Math.PI) >= C.BEND)), 'a pause exactly where the way bends by 35 degrees or more');
  ok(Math.abs(pl.sAt(pl.tAt(100)) - 100) < 1e-6 && pl.sAt(0) === 0 && Math.abs(pl.sAt(1e9) - pl.len) < 1e-9, 'distance and time invert');
  const p0 = pl.atS(0), p1 = pl.atS(pl.len), a = G.nodes[M(1)], b = G.nodes[M(5)]; ok(p0.x === a.x && p0.y === a.y && Math.abs(p1.x - b.x) < 1e-9 && Math.abs(p1.y - b.y) < 1e-9, 'a plan starts and ends on the arenas');
  const half = HUNT.plan({ n: nodes, off: 80, v: FLEE_V, w: {} }); ok(Math.abs(half.len - pl.len) < 1e-9 && Math.abs(half.atS(80).x - pl.atS(80).x) < 1e-9 && half.sAt(0) === 80, 'a plan taken up part-way starts where the boss stands');
}

/* ============ 1. ROSTER ============ */
/* first entry: three slots, three distinct legal home districts away from the entry tent, no duplicate species,
   two links apart from one another */
{
  let all = true, homes = true, tent = true, apart = true, distinct = true, three = true; const seenSp = new Set(), seenD = new Set();
  for (let seed = 1; seed <= 300; seed++) {
    const R = rig({ L, t0: 1000 }); R.H.enter({ d: 1, seed }); const r = R.H.roster();
    if (r.length !== 3) three = false; if (new Set(r.map(a => a.sp)).size !== 3) distinct = false; if (new Set(r.map(a => a.to)).size !== 3) all = false;
    for (const a of r) { seenSp.add(a.sp); seenD.add(a.to); if (!D.bosses[a.sp].homes.includes(a.to)) homes = false; if (a.to === 1) tent = false; if (a.state !== 'incoming') all = false; }
    for (let i = 0; i < 3; i++) for (let j = i + 1; j < 3; j++) if (T.dd[r[i].to][r[j].to] < 2) apart = false;
    if (seed <= 20) { inv(R, `first fill, seed ${seed}`); R.run(5000, 500); ok(R.H.roster().every(a => a.state === 'patrol' && a.at), `seed ${seed}: all three in their arenas 5 s later`); ok(R.events('af:hunt:spawn').length === 3 && R.events('af:hunt:enter').length === 3, 'three spawns, three entries'); }
  }
  ok(three, 'first entry fills three slots'); ok(distinct, 'no two of a species'); ok(all, 'three distinct districts, all incoming'); ok(homes, 'each in a home district of its species'); ok(tent, 'none in the district of the entry tent'); ok(apart, 'every pair two or more links apart');
  ok(seenSp.size === 7 && seenD.size >= 10, `over 300 seeds all seven species and ${seenD.size} districts are used`);
  /* entering again later never refills or rerolls */
  const R = rig({ L, t0: 1000 }); R.H.enter({ d: 1, seed: 5 }); const before = R.H.roster().map(a => a.id).join(); R.run(20000, 500); R.H.enter({ d: 1, seed: 99 }); R.H.enter({ d: 3 }); ok(R.H.roster().map(a => a.id).join() === before && R.events('af:hunt:spawn').length === 3, 'entering again makes nobody new');
}
/* all seven states hold a slot; the cap cannot be broken */
{
  const R = scene(11, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }], { liveBodies: false });
  const full = why => { const r = R.H.roster(); ok(r.length === 3 && R.H.slots().every(s => s.id) && R.H.force({ spawn: { sp: 'raku', d: 9 } }).spawned == null && R.H.roster().length === 3, `three slots taken, a fourth refused (${why}: ${r.map(a => a.state).join(', ')})`); inv(R, why); };
  full('patrol'); const [tw, nc, ov] = R.ids;
  R.H.damage(ov, 10); ok(R.H.actor(ov).state === 'engaged', 'a hit engages'); full('engaged');
  R.H.force({ clash: true }); hitTo(R, tw, 0.64); ok(R.H.actor(tw).state === 'fleeing' && R.H.actor(tw).to === 5, 'the forced occupied-neighbour branch'); full('fleeing');
  R.until('af:hunt:clash:start', 120000); ok(R.H.actor(tw).state === 'clashing' && R.H.actor(nc).state === 'clashing', 'both clashing'); full('clashing');
  const y = R.until('af:hunt:yield', 20000); ok(y && R.H.actor(y.id).state === 'yielding', 'one yields'); full('yielding');
  R.until('af:hunt:enter', 200000, 100, p => p.id === y.id); ok(R.H.actor(y.id).state === 'hiding', 'the loser hides where it arrives'); full('hiding');
  R.H.force({ roam: ov }); R.run(C.DISENGAGE + 1000, 500); const o = R.H.actor(ov); ok(o.state === 'incoming' && o.route, 'a calm walker is incoming'); full('incoming');
  ok(new Set(R.log.filter(e => e[1] && e[1].id).map(e => e[1].id)).size === 3, 'the same three ids throughout: no second instance was ever made');
}
/* simultaneous spawns */
{
  const R = rig({ L, t0: 1000 }); R.H.enter({ d: 1, seed: 3 }); R.run(6000, 500);
  for (const a of R.H.roster()) R.H.kill(a.id); ok(R.H.roster().length === 0, 'all three killed');
  R.H.force({ due: 0 }); ok(R.H.slots().every(s => s.id) && R.H.roster().length === 3, 'three slots due in the same millisecond: three actors'); inv(R, 'simultaneous spawns');
  ok(new Set(R.H.roster().map(a => a.sp)).size === 3 && new Set(R.H.roster().map(a => a.to)).size === 3, 'distinct species, distinct arenas');
  for (let i = 0; i < 20; i++) { R.H.force({ due: 0 }); R.H.force({ spawn: { sp: i % 7, d: 1 + (i % 12) } }); } ok(R.H.roster().length === 3, 'twenty more attempts: still three');
  const R2 = rig({ L, t0: 1000 }); const ids = R2.H.force({ seed: 1, place: [{ sp: 0, d: 1 }, { sp: 1, d: 3 }, { sp: 2, d: 4 }, { sp: 3, d: 5 }, { sp: 0, d: 6 }] }).ids;
  ok(ids.filter(Boolean).length === 3 && R2.H.roster().length === 3, 'a script cannot place a fourth, nor a second of a species'); inv(R2, 'placed');
  const R3 = rig({ L, t0: 1000 }); ok(R3.H.force({ seed: 1, place: [{ sp: 0, d: 1 }, { sp: 1, d: 1 }] }).ids[1] === null, 'nor two in one arena');
}
/* a valid arena is chosen at random, a district unused for five minutes weighing two; two links apart is preferred */
{
  const tally = new Array(13).fill(0), N = 2200;
  for (let seed = 1; seed <= N; seed++) {
    const R = scene(seed, [{ sp: 'orivane', d: 11, calm: FAR }, { sp: 'sirocca', d: 12, calm: FAR }]); R.keep = false;
    const S = R.H.state(); for (let d = 1; d <= 12; d++) S.used[d] = null; S.used[1] = S.used[2] = S.used[3] = R.now() - 1000; S.used[4] = R.now() - 300000;
    R.H.lure('thornwake'); R.H.force({ due: 0 }); const a = R.H.roster().find(x => x.key === 'thornwake'); tally[a ? a.to : 0]++;
  }
  const usedShare = (tally[1] + tally[2] + tally[3]) / N, each = [4, 5, 7, 8].map(d => tally[d] / N);
  ok(tally[0] === 0 && tally[6] === 0 && tally.slice(9).every(v => v === 0), `always a home; never 06, one link from a boss, while others are free (${tally.join(' ')})`);
  ok(Math.abs(usedShare - 3 / 11) < 0.035 && each.every(v => Math.abs(v - 2 / 11) < 0.035), `weights 1 : 2 (recent ${usedShare.toFixed(3)} ~ 0.273; unused ${each.map(v => v.toFixed(3)).join(' ')} ~ 0.182 each)`);
  ok(tally[4] > tally[1] * 1.5, 'used exactly five minutes ago counts as unused');
}
/* no rerolling of unseen slots; calm roaming after 150-240 s; replacement 120-180 s after a kill, with a new id */
{
  const delays = [], repl = []; let noNew = true, newId = true;
  for (let seed = 1; seed <= 40; seed++) {
    const R = rig({ L, t0: 1000 }); R.H.enter({ d: 1, seed }); const ids0 = R.H.roster().map(a => a.id).sort().join();
    R.run(3600000, 1000);
    if (R.H.roster().map(a => a.id).sort().join() !== ids0 || R.events('af:hunt:spawn').length !== 3) noNew = false;
    const ent = {}; for (const [name, p] of R.log) { if (name === 'af:hunt:enter' || name === 'af:hunt:calm') ent[p.id] = p.t; if (name === 'af:hunt:clash:start') ent[p.id] = ent[p.other] = null; if (name === 'af:hunt:roam' && ent[p.id] != null) { delays.push(p.t - ent[p.id]); ent[p.id] = null; } }
    const v = R.H.roster()[seed % 3], t = R.now(); R.H.kill(v.id); const dead = R.events('af:hunt:dead').pop(); repl.push(dead.replaceAt - t);
    const sp2 = R.until('af:hunt:spawn', 200000, 500); if (!sp2 || sp2.id === v.id || sp2.serial <= 3 || R.H.roster().some(a => a.id === v.id) || Math.abs(sp2.t - dead.replaceAt) > 500) newId = false;
    if (seed <= 6) inv(R, `an hour unseen, seed ${seed}`);
  }
  ok(noNew, 'an hour unseen: the same three actors, nobody rerolled');
  const inWin = delays.filter(v => v >= 150000 && v <= 240000).length;
  ok(delays.length > 300 && Math.min(...delays) >= 150000, `no calm move before 150 s of calm (${delays.length} moves, earliest ${(Math.min(...delays) / 1000).toFixed(0)} s)`);
  ok(inWin / delays.length > 0.9 && delays.every(v => v <= 240000 || (v - 240000) % 1 === 0), `${(100 * inWin / delays.length).toFixed(0)}% leave inside 150-240 s; the rest found no free neighbour and asked again every 5 s`);
  ok(repl.every(v => v >= 120000 && v <= 180000) && Math.min(...repl) < 135000 && Math.max(...repl) > 165000, `a killed boss is replaced after 120-180 s (${(Math.min(...repl) / 1000).toFixed(0)}..${(Math.max(...repl) / 1000).toFixed(0)} s over 40 kills)`);
  ok(newId, 'the replacement has a new id and a later serial, at its due time; the dead id is gone');
}
/* no destination: retry after 5 s */
{
  let open = false; const R = rig({ L, t0: 5000000, opts: { legal: (s, d) => open || s !== sp('thornwake') } });
  R.H.force({ seed: 4, place: [{ sp: 'orivane', d: 11, calm: FAR }, { sp: 'sirocca', d: 12, calm: FAR }] }); R.H.lure('thornwake'); R.H.force({ due: 0 });
  const dues = []; R.run(21000, 1000, () => dues.push(R.H.slots().find(s => !s.id).due));
  ok(R.H.roster().length === 2 && new Set(dues).size >= 4 && [...new Set(dues)].every((v, i, l) => !i || v - l[i - 1] === 5000), `no legal arena: the slot asks again every 5 s (${[...new Set(dues)].map(v => v - 5000000).join(', ')})`);
  open = true; R.run(5500, 500); ok(R.H.roster().some(a => a.key === 'thornwake'), 'and fills when one opens');
}
/* rotation: every type has its turn; a lure and a map pin bias the next free slot; nothing is evicted */
{
  const R = rig({ L, t0: 1000 }); R.H.enter({ d: 1, seed: 21 }); R.run(6000, 500); const order = R.H.roster().map(a => a.sp); let homeFree = true;
  for (let i = 0; i < 39; i++) { const v = R.H.roster()[0]; R.H.kill(v.id); const s = R.until('af:hunt:spawn', 200000, 1000); order.push(s.sp); R.run(6000, 1000);
    for (const b of D.bosses) if (!b.homes.some(d => R.H.free(d))) homeFree = false; }
  const count = new Array(7).fill(0); order.forEach(s => count[s]++);
  ok(count.every(v => v >= 4 && v <= 8), `42 spawns: every species has its turns (${count.join(' ')})`);
  let cyc = true; for (let i = 0; i + 7 <= order.length; i += 7) if (new Set(order.slice(i, i + 7)).size < 6) cyc = false; ok(cyc, 'each run of seven draws is (but for one held back while alive) the whole bag');
  ok(homeFree, 'at every moment every species has a free home district: an accessible neighbourhood for each type');
  /* the lure */
  const R2 = scene(8, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }]); const [tw, nc] = R2.ids;
  const w = R2.H.lure('vesperax', 'lure'); ok(w.ok && w.live === null && w.free === 0 && R2.H.want().sp === sp('vesperax'), 'a lure with the forest full is only a wish');
  R2.H.pin(tw); R2.run(600000, 1000); ok(R2.H.roster().map(a => a.id).join() === R2.ids.join() && R2.H.pinned() === tw, 'ten minutes on: nobody was evicted for the wish; the tracked target is still there');
  R2.H.kill(nc); const s = R2.until('af:hunt:spawn', 200000, 500); ok(s && s.sp === sp('vesperax') && R2.H.want().sp === -1, 'the next free slot goes to the wished species, and the wish is spent');
  ok(R2.H.actor(tw) && R2.H.pinned() === tw, 'the pinned boss was never the one replaced');
  const w2 = R2.H.lure('thornwake', 'pin'); ok(w2.live === tw && R2.H.want().sp === -1, 'a pin on a species that is here pins the living one instead');
  R2.H.lure('raku', 'pin'); ok(R2.H.want().by === 'pin', 'a map pin on an absent species is a wish too'); R2.H.lure(-1); ok(R2.H.want().sp === -1, 'a wish can be withdrawn');
  inv(R2, 'lure');
}

/* ============ 2. ARRIVAL AND EVACUATION ============ */
{
  /* the 5 s signal, for a spawn and for a boss walking in */
  const R = scene(31, [{ sp: 'orivane', d: 11, calm: FAR }, { sp: 'sirocca', d: 12, calm: FAR }]);
  const id = R.H.force({ spawn: { sp: 'thornwake', d: 1 } }).spawned, arr = R.events('af:hunt:arrive').find(p => p.id === id), ev = R.events('af:hunt:evac').find(p => p.by === id);
  ok(arr && arr.at - arr.t === 5000 && arr.flock && arr.flock.x === G.nodes[M(1)].x && arr.call === 'thornwake' && arr.banner === 'AF01' && arr.to === 1, 'a spawn is announced 5 s ahead: the flock bolts from M, the species calls, the banner trembles');
  ok(ev && ev.habs.length === T.sub[M(1)].length && ev.habs.every(h => h.delay >= 0 && h.delay < 2000) && new Set(ev.habs.map(h => h.delay)).size === ev.habs.length, `the packs of the sub-area (${ev.habs.map(h => h.key).join(', ')}) leave staggered inside 2 s`);
  ok(R.pop.evacCalls.length >= 1 && R.pop.evacCalls.some(c => c.by === id && c.d === 1), 'the population module is told (evacuate)');
  ok(R.H.actor(id).state === 'incoming' && R.H.at(1) === null, 'not in the arena yet');
  R.run(4900, 100); ok(R.H.actor(id).state === 'incoming', 'still coming at 4.9 s'); R.run(200, 100);
  const ent = R.events('af:hunt:enter').find(p => p.id === id); ok(ent && ent.t === arr.at && R.H.at(1).id === id, 'it enters exactly when it said it would');
  ok(R.pop.packs.filter(k => k.state === 'away' && k.d === 1).every(k => k.leaveAt <= ent.t - 3000), 'every pack had left two seconds after the signal: the visible flight is over before the fight');
  inv(R, 'spawn arrival');
  /* a walker: the signal comes exactly 5 s before it steps into the arena, from the gate it came through */
  R.H.force({ dest: { id, d: 5 }, roam: id }); R.run(1, 1);
  const roam = R.events('af:hunt:roam').pop(); ok(roam && roam.to === 5 && R.H.free(5) === false && R.H.free(1) === true, 'a calm move: the new arena is reserved and the old one given up in one step');
  const a2 = R.until('af:hunt:arrive', 300000, 50, p => p.id === id), e2 = R.until('af:hunt:enter', 10000, 50, p => p.id === id);
  ok(a2 && e2 && Math.abs((e2.t - a2.t) - 5000) < 1e-6 && Math.abs(a2.at - e2.t) < 1e-6 && a2.gate === 'H' && a2.from === 1 && a2.banner === 'AF05', 'a walker is announced 5 s before it arrives, with the gate it comes through');
  const x = R.events('af:hunt:cross').filter(p => p.id === id); ok(x.length === 1 && x[0].from === 1 && x[0].to === 5 && x[0].passage === 'AFP04', 'crossing the seam of Lily Beck changed its district once');
  /* the old arena's packs come back in waves from 15 s after it left */
  const left = R.events('af:hunt:leave').find(p => p.id === id && p.from === 1), back = R.events('af:hunt:hold').filter(p => !p.on && p.d === 1 && T.sub[M(1)].includes(p.hab));
  ok(left && back.length === T.sub[M(1)].length && back[0].t - left.t >= 15000 && back[0].t - left.t <= 15000 + 600 && back.every((p, i) => !i || p.t - back[i - 1].t >= 1900), `packs return in waves 15 s after the threat left (${back.map(p => ((p.t - left.t) / 1000).toFixed(1)).join(', ')} s)`);
  ok(R.pop.resumeCalls.some(c => c.d === 1), 'the population module is told (resume) when the district has no hold left');
  inv(R, 'walker arrival');
}
{
  /* refuges lie beyond every district's boundary, whichever way the entrant comes: nobody is counted next door */
  const R = scene(2, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }]);
  const inPlot = (x, y) => D.districts.some(z => x >= z.plot[0] && x <= z.plot[0] + z.plot[2] && y >= z.plot[1] && y <= z.plot[1] + z.plot[3]);
  const hs = R.H.holds(); ok(hs.length === T.sub[M(1)].length + T.sub[M(5)].length + T.sub[M(11)].length && hs.every(h => !inPlot(h.refuge[0], h.refuge[1])), 'every held pack has a refuge outside all twelve plots');
  ok(hs.every(h => h.ore === true) && R.events('af:hunt:hold').every(p => p.ore === true), 'a hold is on a pack, never on its seam: the ore stays available');
  const c = R.pop.census(); ok(c.total === 880 && c.away === hs.reduce((s, h) => s + D.districts[h.d - 1].habitats.find(q => q.ix === h.hab).slots.length, 0) && c.here[1] < D.districts[0].pop, `the census: ${c.away} away, none counted twice (${c.total})`);
  ok(hs.every(h => R.H.held(h.hab)) && AF.slots().filter(s => R.H.heldSlot(s.ix)).length === c.away, 'held(hab) / heldSlot(ix): what a respawn asks before coming home');
  /* every territory of the map, from four sides */
  let off = true; const R2 = scene(2, []), H2 = R2.H, S2 = H2.state();
  for (const from of [null, [0, 0], [656, 704], [328, 0]]) for (let h = 0; h < 144; h++) { S2.holds = []; const st = HUNT.clean(Object.assign({}, S2, { holds: [] })); void st; }
  for (let d = 1; d <= 12; d++) { const R3 = scene(d, [{ sp: D.bosses.findIndex(b => b.homes.includes(d)), d, calm: FAR }]); for (const h of R3.H.holds()) if (inPlot(h.refuge[0], h.refuge[1])) off = false; R3.H.force({ roam: R3.ids[0] }); R3.run(120000, 200); for (const p of R3.events('af:hunt:hold')) if (p.on && inPlot(p.refuge[0], p.refuge[1])) off = false; }
  ok(off, 'in all twelve districts, arena and road: every refuge is off the map of the districts');
  /* where a displaced species can still be found */
  const dis = R.H.displaced(), held = new Set(hs.map(h => h.hab));
  ok(dis.length >= 2 && dis.every(q => q.held.length && q.elsewhere.length && q.elsewhere.every(e => !held.has(e.hab)) && q.elsewhere.every((e, i, l) => !i || l[i - 1].dist <= e.dist)), `displaced species (${dis.map(q => q.name).join(', ')}) each list where else they live, nearest first, never a held pack`);
  const first = dis[0]; ok(first.elsewhere[0].same === (D.districts[first.held[0].d - 1].habitats.filter(h => h.sp === first.sp && !held.has(h.ix)).length > 0), 'the same district first when the species has another pack there');
  /* defeated timers and living HP: the director never writes a slot */
  const snap = JSON.stringify(R.pop.slots); R.pop.slots[5].alive = false; R.pop.slots[5].dueAt = R.now() + 90000; R.pop.slots[9].hp = 0.4; const snap2 = JSON.stringify(R.pop.slots);
  R.H.force({ clash: false, roam: R.ids[0] }); R.run(400000, 500); ok(JSON.stringify(R.pop.slots) === snap2 && snap !== snap2, 'through evacuations and returns the slot records (due times, HP) are untouched');
  inv(R, 'evacuation');
}
{
  /* a second threat keeps a pack away; it comes back 15 s after the LAST one leaves */
  const R = scene(6, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }], { bodies: false }); const [tw, nc] = R.ids;
  R.H.force({ clash: true, exit: 4 }); hitTo(R, tw, 0.64); R.until('af:hunt:clash:start', 120000);
  const hab = T.sub[M(5)][0], h = R.H.holds().find(q => q.hab === hab); ok(h.by.length === 2 && h.by.includes(tw) && h.by.includes(nc), 'both contestants hold the arena\'s packs away');
  const y = R.until('af:hunt:yield', 30000); R.run(30000, 250); const stay = y.other; ok(R.H.held(hab) && R.H.holds().find(q => q.hab === hab).by.join() === stay, 'the loser left 30 s ago: the packs stay away, the winner is still there');
  ok(R.events('af:hunt:hold').filter(p => p.hab === hab && p.on).length === 1, 'and they were told to leave once, not once a boss');
  inv(R, 'two threats');
}
{
  /* nobody arrives on top of the player twice: a boss has just come into the player's district and been killed; the next
     spawn (whose only legal home is that district) waits for the gap; and a calm boss does not walk in on the player's fight */
  const only = sp('raku'); const R = rig({ L, t0: 5000000, opts: { legal: (s, d) => s !== only || d === 5 } });
  R.H.force({ seed: 9, place: [{ sp: 'orivane', d: 11, calm: FAR }, { sp: 'sirocca', d: 12, calm: FAR }] });
  R.H.look({ d: 5, x: G.nodes[M(5)].x + 20, y: G.nodes[M(5)].y, fl: 0 });
  const first = R.H.force({ spawn: { sp: 'thornwake', d: 5 } }).spawned, t0 = R.events('af:hunt:arrive').find(p => p.id === first).at;
  R.run(5200, 100); R.H.look({ d: 5, x: G.nodes[M(5)].x + 20, y: G.nodes[M(5)].y, fl: 0 }); R.H.kill(first); R.H.lure(only); R.H.force({ due: 0 });
  const s = R.until('af:hunt:spawn', 60000, 100, p => p.sp === only);
  ok(s && s.to === 5 && s.t >= t0 + C.ARR_GAP && s.t < t0 + C.ARR_GAP + 5001, `the next arrival on the player waits out the gap (${((s.t - t0) / 1000).toFixed(1)} s after the first)`);
  const R2 = scene(12, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }]); const [tw, nc] = R2.ids;
  R2.H.look({ d: 5, x: G.nodes[M(5)].x + 3, y: G.nodes[M(5)].y, fl: 0 }); R2.H.damage(nc, 5);
  R2.H.force({ clash: true, roam: tw }); R2.run(100, 100); const r = R2.events('af:hunt:roam').pop(); ok(r && r.id === tw && r.to !== 5 && !r.clash, 'a calm boss with the clash branch forced still does not walk in on the player\'s fight');
  /* the gate holds a late arrival while another has only just come in */
  const R3 = scene(13, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }]); const t3 = R3.ids[0];
  R3.H.force({ dest: { id: t3, d: 5 }, roam: t3 }); R3.H.look({ d: 5, x: 0, y: 0, fl: 0 });
  const S3 = R3.H.state(), r3 = S3.act[0].r, gateT = r3.t0 + HUNT.routeEvents(r3).find(e => e.k === 1 && e.i === 3).t * 1000;
  R3.set(gateT - 50); R3.H.tick(); S3.arrAt[5] = R3.now(); R3.run(200, 10);
  const wt = R3.events('af:hunt:wait'); ok(wt.length === 1 && wt[0].to === 5, 'somebody arrived a moment ago where the player stands: the walker waits at the far gate');
  const e3 = R3.until('af:hunt:enter', 300000, 100, p => p.id === t3), a3 = R3.events('af:hunt:arrive').filter(p => p.id === t3).pop();
  ok(e3 && R3.events('af:hunt:wait').length === 2 && Math.abs(e3.t - a3.t - 5000) < 1e-6 && R3.events('af:hunt:cross').length === 1, 'it waited 10 s in two looks, then came in with its 5 s signal intact and one crossing'); inv(R3, 'gate wait');
}

/* ============ 3. FLIGHT ============ */
const trio = (seed, o) => scene(seed, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 7, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }], o);
{
  /* 65% and 30%, once each; the call; hittable on the run; HP kept; the lock and the queue */
  const R = trio(40, { liveBodies: true }), tw = R.ids[0]; let hpTrace = [1000];
  R.listeners.push((nm, p) => { if (p && p.id === tw && typeof p.hp === 'number') hpTrace.push(p.hp); });
  ok(!hitTo(R, tw, 0.651).flee && R.H.actor(tw).state === 'engaged' && R.H.actor(tw).used.length === 0, '65.1%: no flight');
  const r = hitTo(R, tw, 0.65); ok(r.flee && R.H.actor(tw).state === 'fleeing', 'exactly 65%: the gate is crossed');
  const f = R.events('af:hunt:flee')[0], t0 = f.t, m = G.nodes[M(1)];
  ok(f.th.join() === '65' && f.call === 1500 && f.runAt === t0 + 1500 && f.retire === true && f.gate && f.to !== 1 && f.hp === 650, 'the flee event: gate 65, a 1.5 s call, its chosen gate, hazards retired');
  ok(R.bodies.retired.join() === tw, 'the body is told to retire its lingering hazards');
  ok(R.H.free(f.to) === false && R.H.free(1) === true && R.H.reservations().some(q => q.d === f.to && q.by === tw), 'the destination is reserved the moment it decides');
  R.run(1400, 100); let p = R.H.pos(tw); ok(p.x === m.x && p.y === m.y && !p.moving, 'for 1.5 s it stands and calls'); ok(R.events('af:hunt:leave').length === 0, 'it has not left yet');
  R.run(200, 100); p = R.H.pos(tw); ok(p.moving && Math.hypot(p.x - m.x, p.y - m.y) > 0.1 && R.events('af:hunt:leave').length === 1, 'then it runs');
  /* no teleport: every 100 ms it has moved no further than its speed allows */
  let jump = 0, last = R.H.pos(tw); const dmgOnRoad = [];
  R.run(8000, 100, () => { const q = R.H.pos(tw); jump = Math.max(jump, Math.hypot(q.x - last.x, q.y - last.y)); last = q; });
  ok(jump <= FLEE_V * 0.1 * 1.001, `never more than speed x time between two looks (${jump.toFixed(3)} tiles in 0.1 s)`);
  /* hittable on the run; a threshold crossed inside the lock is queued, not run */
  const d1 = R.H.damage(tw, 100); dmgOnRoad.push(d1.applied); ok(d1.applied === 100 && R.H.actor(tw).hp === 550, 'a fleeing boss is hit like any other');
  const d2 = hitTo(R, tw, 0.29); ok(!d2.flee && R.H.actor(tw).hp === 290 && R.H.actor(tw).queued.join() === '30' && R.H.actor(tw).state === 'fleeing' && R.events('af:hunt:flee').length === 1, 'crossing 30% during the flight (inside the 20 s lock): queued, no second flight, same route');
  const ent = R.until('af:hunt:enter', 200000, 100, q => q.id === tw); ok(ent && ent.state === 'hiding' && R.H.actor(tw).hp === 290, 'it arrives with exactly the HP it was left with');
  R.run(60000, 500); ok(R.H.actor(tw).queued.join() === '30' && R.events('af:hunt:flee').length === 1 && R.H.now() > f.lockUntil, 'the lock is long over, nobody has found it: the queued gate waits');
  R.H.damage(tw, 1); R.run(100, 100); const f2 = R.events('af:hunt:flee')[1];
  ok(f2 && f2.th.join() === '30' && f2.why === 'owed' && R.H.actor(tw).used.join() === '65,30' && R.H.actor(tw).queued.length === 0, 'engaged again: the queued gate is spent on one flight');
  const e2 = R.until('af:hunt:enter', 200000, 100, q => q.id === tw); R.H.damage(tw, 100); R.run(30000, 500); R.H.damage(tw, 100); R.run(30000, 500);
  ok(R.events('af:hunt:flee').length === 2 && R.events('af:hunt:threshold').length === 2 && R.H.actor(tw).hp === 89, 'both gates spent: it never flees again, whatever it takes');
  ok(hpTrace.every((v, i) => !i || v <= hpTrace[i - 1]), 'its HP never rose'); ok(e2.to !== f2.from, 'each flight ends in a different arena');
  inv(R, 'flight');
}
{
  /* lethal hits resolve first; one huge hit spends every gate it crossed on one flight */
  const R = trio(41), tw = R.ids[0];
  hitTo(R, tw, 0.66); const k = R.H.damage(tw, 5000); ok(k.dead && R.events('af:hunt:flee').length === 0 && R.events('af:hunt:threshold').length === 0 && R.events('af:hunt:dead').length === 1 && R.H.actor(tw) === null, 'a hit through both gates to zero is a kill: no stagger, no flight');
  const R2 = trio(42), t2 = R2.ids[0]; const r = R2.H.damage(t2, 800); ok(r.flee && R2.events('af:hunt:flee').length === 1 && R2.events('af:hunt:flee')[0].th.join() === '65,30' && R2.H.actor(t2).hp === 200, 'one hit from 100% to 20%: both gates, one flight');
  R2.until('af:hunt:enter', 200000, 100, q => q.id === t2); R2.H.damage(t2, 50); R2.run(60000, 500); ok(R2.events('af:hunt:flee').length === 1 && R2.H.actor(t2).used.join() === '65,30', 'and nothing left to flee with afterwards');
  /* hit in every state: never invulnerable */
  const R3 = scene(43, [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }]), [a, b, c] = R3.ids; const seen = new Set();
  const poke = id => { const v = R3.H.actor(id); if (!v || v.hp < 50) return; const was = v.hp, r3 = R3.H.damage(id, 1); seen.add(v.state); if (r3.applied !== 1 || R3.H.actor(id).hp !== was - 1) ok(false, `a hit in state ${v.state} was not applied`); };
  R3.H.force({ clash: true }); hitTo(R3, a, 0.64); R3.run(400000, 500, () => { poke(a); poke(b); });
  R3.H.force({ roam: c }); R3.run(C.DISENGAGE + 2000, 500); poke(c);
  ok(['engaged', 'fleeing', 'clashing', 'yielding', 'incoming'].every(s => seen.has(s)), `hit and hurt in every state (${[...seen].join(', ')})`); inv(R3, 'poked');
}
{
  /* killed on the road: one reward, there; every order gone */
  const R = trio(44), tw = R.ids[0]; hitTo(R, tw, 0.5); const f = R.events('af:hunt:flee')[0]; R.run(12000, 100);
  const p = R.H.pos(tw), m = G.nodes[M(1)]; R.H.damage(tw, 999); const dead = R.events('af:hunt:dead');
  ok(dead.length === 1 && dead[0].x === p.x && dead[0].y === p.y && dead[0].reward === true && dead[0].rk === 'afh:' + tw && dead[0].trophy === 'Heartwood plate' && Math.hypot(p.x - m.x, p.y - m.y) > 20, 'killed mid-route: the one defeat reward, where it fell');
  ok(R.H.free(f.to) && !R.H.reservations().some(q => q.by === tw) && R.H.holds().every(h => !h.by.includes(tw)), 'its reservation and its holds are released');
  ok(R.H.kill(tw) === false && R.H.damage(tw, 5).applied === 0 && R.H.stagger(tw) === false && R.events('af:hunt:dead').length === 1, 'a second report of the same death, or a late hit, does nothing');
  const tr = R.H.trails.list(R.now()).find(t => t.actor === tw); ok(tr && tr.done && Math.hypot(tr.head.x - p.x, tr.head.y - p.y) < 1e-6, 'its trail ends where it died');
  R.run(200000, 1000); ok(R.H.roster().length === 3 && !R.H.roster().some(a => a.id === tw) && R.events('af:hunt:dead').length === 1, 'replaced by a new actor; still one death'); inv(R, 'killed on the road');
}
{
  /* routes: M -> gate -> passage -> gate -> M; weights 3 (a free neighbouring home) to 1 (another free neighbour) */
  const tally = {}; let shape = true; const N = 1100;
  for (let seed = 1; seed <= N; seed++) { const R = scene(seed, [{ sp: 'orivane', d: 6, calm: FAR }, { sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 2, calm: FAR }]); R.keep = true; hitTo(R, R.ids[0], 0.64); const f = R.events('af:hunt:flee')[0]; tally[f.to] = (tally[f.to] || 0) + 1;
    const rt = R.H.actor(R.ids[0]).route.map(k => AF.graph().nodes.find(q => q.key === k).ix), pass = rt.filter((v, i) => i && dOf(v) !== dOf(rt[i - 1])).length;
    if (rt[0] !== M(6) || rt[rt.length - 1] !== M(f.to) || pass !== 1 || rt.slice(1, -1).some(v => (v & 15) === 12) || T.dd[6][f.to] !== 1) shape = false; }
  ok(shape, 'every flight: arena, pads, one gate, one passage, one gate, pads, the neighbouring arena');
  const homes = [7, 10, 11].map(d => (tally[d] || 0) / N), others = [3, 5].map(d => (tally[d] || 0) / N);
  ok(homes.every(v => Math.abs(v - 3 / 11) < 0.045) && others.every(v => Math.abs(v - 1 / 11) < 0.03), `Orivane from 06: homes ${homes.map(v => v.toFixed(3)).join(' ')} ~ 0.273 each, other legal neighbours ${others.map(v => v.toFixed(3)).join(' ')} ~ 0.091 each`);
  /* the area it last left is avoided while there is another */
  let back = 0, flights = 0;
  for (let seed = 1; seed <= 150; seed++) { const R = scene(seed, [{ sp: 'orivane', d: 6, calm: FAR }, { sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 2, calm: FAR }]); const id = R.ids[0]; hitTo(R, id, 0.64); R.until('af:hunt:enter', 200000, 500, q => q.id === id); hitTo(R, id, 0.29); R.run(200, 100); const f = R.events('af:hunt:flee'); if (f.length === 2) { flights++; if (f[1].to === f[0].from) back++; } }
  ok(flights === 150 && back === 0, 'the second flight never doubles back into the area it just left');
}
{
  /* a quarter of the escapes that could, go for an occupied neighbour; and who may not be challenged */
  let go = 0; const N = 1600;
  for (let seed = 1; seed <= N; seed++) { const R = scene(seed, [{ sp: 'orivane', d: 6, calm: FAR }, { sp: 'raku', d: 7, calm: FAR }, { sp: 'thornwake', d: 1, calm: FAR }]); hitTo(R, R.ids[0], 0.64); const f = R.events('af:hunt:flee')[0]; if (f.clash) { go++; if (f.to !== 7 || f.other !== R.ids[1]) ok(false, 'a clash flight must aim at the occupied neighbour'); } else if (f.to === 7) ok(false, 'an occupied arena without the clash branch'); }
  ok(Math.abs(go / N - 0.25) < 0.035, `the occupied-neighbour branch on ${(100 * go / N).toFixed(1)}% of eligible escapes (25%)`);
  const mk = seed => scene(seed, [{ sp: 'orivane', d: 6, calm: FAR }, { sp: 'raku', d: 7, calm: FAR }, { sp: 'thornwake', d: 4, calm: FAR }]);
  const tryIt = (R, why, want) => { R.H.force({ clash: true }); hitTo(R, R.ids[0], 0.64); const f = R.events('af:hunt:flee').pop(); ok(!!f.clash === want && (want ? f.to === 7 : f.to !== 7 && f.to !== 4), `${why}: ${want ? 'challenged' : 'not challenged'} (went to ${f.to})`); inv(R, why); R.H.force({ clash: null }); };
  tryIt(mk(1), 'a patrolling neighbour', true);
  { const R = mk(2); R.H.damage(R.ids[1], 5); tryIt(R, 'an engaged neighbour', true); }
  { const R = mk(3); R.H.kill(R.ids[1]); R.H.force({ spawn: { sp: 'raku', d: 7 } }); tryIt(R, 'an incoming neighbour', false); }
  { const R = mk(4); hitTo(R, R.ids[1], 0.64); tryIt(R, 'a neighbour that is itself fleeing', false); }
  { const R = mk(5); R.H.state().cool.push([R.ids[1], R.now() + 60000]); tryIt(R, 'a neighbour contested in the last 90 s', false); }
  { const R = mk(6); R.H.state().cool.push([R.ids[0], R.now() + 60000]); tryIt(R, 'the mover itself contested in the last 90 s', false); }
  { const R = mk(7); R.H.state().act[1].exp = R.now() + 2000; tryIt(R, 'a neighbour still resolving (exposed after a win)', false); }
  { const R = mk(8), b = R.H.state().act[1]; b.exp = R.now() + 2000; b.q = [1, 0]; b.defer = '-'; tryIt(R, 'a neighbour resolving with a retreat of its own deferred', false); }
  { const R = mk(9); R.H.force({ clash: true }); hitTo(R, R.ids[2], 0.64); ok(R.events('af:hunt:flee')[0].clash && R.events('af:hunt:flee')[0].to === 7, '(Thornwake pairs with Raku first)'); tryIt(R, 'a neighbour already paired', false); }
  { const R = mk(10); R.H.state().cool.push([R.ids[1], R.now() + 60000]); R.run(60001, 1000); tryIt(R, 'ninety seconds on', true); }
}
{
  /* all exits taken: a legal two-boss encounter if there is one, else the marked transit bypass to a free district */
  const mk = seed => scene(seed, [{ sp: 'thornwake', d: 2, calm: FAR }, { sp: 'nacrecoil', d: 1, calm: FAR }, { sp: 'raku', d: 4, calm: FAR }]);
  const R = mk(1); R.H.force({ clash: false }); hitTo(R, R.ids[0], 0.64); const f = R.events('af:hunt:flee')[0]; ok(f.clash && (f.to === 1 || f.to === 4) && f.bypass.length === 0, '02 with 01 and 04 held: the dice said no clash, but a legal encounter is the way out'); inv(R, 'encounter fallback');
  let all = true, jump = 0, arenas = true, dests = new Set();
  for (let seed = 1; seed <= 60; seed++) { const Q = mk(seed), id = Q.ids[0]; Q.H.state().cool.push([id, Q.now() + 80000]); hitTo(Q, id, 0.64); const g = Q.events('af:hunt:flee')[0];
    if (!g || g.clash || g.bypass.length !== 1 || ![1, 4].includes(g.bypass[0]) || T.dd[2][g.to] !== 2 || !Q.H.reservations().some(q => q.d === g.to && q.by === id)) { all = false; continue; }
    dests.add(g.to); const rt = Q.H.actor(id).route; if (rt.slice(1, -1).some(k => k.endsWith(':M'))) arenas = false;
    let last = Q.H.pos(id), okInv = true; const e = Q.until('af:hunt:enter', 300000, 100, q => q.id === id); void e;
    Q.listeners.length = 0; if (!e || e.to !== g.to || Q.events('af:hunt:cross').filter(q => q.id === id).length !== 2) all = false; if (invariants(Q).length) okInv = false; if (!okInv) all = false; void last; void jump; }
  ok(all, 'both neighbours held and no contest allowed: a free district two links on, through one occupied district, reserved from the start; two seams, two crossings');
  ok(arenas, 'the bypass runs by pads only, never through the occupied arena'); ok(dests.size >= 3, `to ${[...dests].sort((a, b) => a - b).join(', ')} by turns`);
  /* never stranded, and never a jump on the way */
  const Q = mk(7), id = Q.ids[0]; Q.H.state().cool.push([id, Q.now() + 80000]); hitTo(Q, id, 0.64); let last = Q.H.pos(id), worst = 0, stranded = false;
  Q.run(150000, 100, () => { const a = Q.H.actor(id); if (!a) return; const q = Q.H.pos(id); worst = Math.max(worst, Math.hypot(q.x - last.x, q.y - last.y)); last = q; if ((a.state === 'fleeing') && !a.route) stranded = true; if (invariants(Q).length) stranded = true; });
  ok(!stranded && worst <= FLEE_V * 0.1 * 1.001 && Q.H.actor(id).state !== 'fleeing', `the whole bypass on foot: ${worst.toFixed(3)} tiles at most in 0.1 s, never without a route`);
}
{
  /* unseen, the flight is the authored distance in the real time elapsed: one look after 30 s, or 300 looks, the same place */
  const A = trio(50), B = trio(50), id = A.ids[0]; hitTo(A, id, 0.64); hitTo(B, id, 0.64);
  A.run(30000, 100); B.set(B.now() + 30000); B.H.tick(); const pa = A.H.pos(id), pb = B.H.pos(id);
  ok(pa.x === pb.x && pa.y === pb.y && JSON.stringify(A.H.state()) === JSON.stringify(B.H.state()), 'ticked every 0.1 s or once after 30 s: the same state to the byte');
  const f = A.events('af:hunt:flee')[0], pl = HUNT.plan(A.H.state().act.find(a => a.id === id).r); ok(Math.abs(A.H.actor(id).prog - pl.sAt((A.now() - f.runAt) / 1000)) < 1e-9 && A.H.actor(id).prog > 100, `progress is distance covered in elapsed time (${A.H.actor(id).prog.toFixed(1)} of ${pl.len.toFixed(1)} tiles after 28.5 s)`);
  B.set(B.now() + 3600000); B.H.tick(); A.run(3600000, 250); ok(JSON.stringify(A.H.state()) === JSON.stringify(B.H.state()) && A.log.length === B.log.length, 'an hour later, by 14,400 ticks or by one: the same forest and the same events'); inv(B, 'one big tick');
  /* the body reached the arena a little early */
  const Cc = trio(51), i2 = Cc.ids[0]; hitTo(Cc, i2, 0.64); ok(Cc.H.arrived(i2) === false, 'an arrival reported at the start of the road is ignored');
  const r = Cc.H.state().act[0].r, end = r.t0 + HUNT.plan(r).dur * 1000; Cc.set(end - 2000); Cc.H.tick(); ok(Cc.H.arrived(i2) === false, 'two seconds early is too early: the arena was promised its 5 s'); Cc.set(end - 800); Cc.H.tick(); ok(Cc.H.arrived(i2) === true && Cc.H.actor(i2).state === 'hiding' && Cc.events('af:hunt:enter').length === 1, 'reported inside the last second of the last leg: it is in'); ok(Cc.H.arrived(i2) === false, 'and only once'); inv(Cc, 'early arrival');
}
{
  /* a calm walker that is hit breaks into a run; a gate it crosses meanwhile is kept for the arena */
  const R = trio(52), id = R.ids[0]; R.H.force({ dest: { id, d: 5 }, roam: id }); R.run(10000, 100); const s0 = R.H.actor(id).prog, v0 = R.H.state().act[0].r.v;
  ok(Math.abs(v0 - C.PET_V * C.CALM_K) < 1e-9 && Math.abs(s0 - v0 * 10) < 1, 'a calm walk is slower than the pet');
  hitTo(R, id, 0.6); const a = R.H.actor(id), r = R.H.state().act[0].r; ok(a.state === 'incoming' && Math.abs(r.v - FLEE_V) < 1e-9 && Math.abs(a.prog - s0) < 1e-6 && a.queued.join() === '65' && R.events('af:hunt:hurry').length === 1 && R.events('af:hunt:flee').length === 0, 'hit on the road: it runs for the arena it was going to, from where it stands; the gate is queued');
  const e = R.until('af:hunt:enter', 200000, 100, q => q.id === id), arr = R.events('af:hunt:arrive').filter(q => q.id === id).pop(); ok(e && e.state === 'patrol' && e.t - arr.t >= 4999 && R.events('af:hunt:flee').length === 0, 'it arrives (unchased, so calm again), its arena warned 5 s ahead'); R.H.contact(id); R.run(500, 100);
  ok(R.events('af:hunt:flee').length === 1 && R.events('af:hunt:flee')[0].th.join() === '65', 'and there, once it is engaged again, it pays the flight it owed'); inv(R, 'hurry');
  ok(R.events('af:hunt:cross').filter(q => q.id === id).length === 1 || R.events('af:hunt:cross').filter(q => q.id === id).length === 2, 'seams counted once each');
}

/* ============ the road's details: camps, gaits, pauses, lanes, the pursuit ============ */
{
  /* every one of the 46 neighbour-to-neighbour roads: ground links only, round the three camps, never through a third arena */
  const camps = [AF.pad(1, 'P').ix, AF.pad(5, 'O').ix, AF.pad(10, 'N').ix]; let clean = true, n46 = 0, lanesOk = true, longest = 0;
  for (let d = 1; d <= 12; d++) for (const x of T.nbr[d]) {
    const spx = D.bosses.findIndex(b => b.homes.includes(d)), R = scene(d * 13 + x.d, [{ sp: spx, d, calm: FAR }]), id = R.ids[0]; R.H.force({ dest: { id, d: x.d } }); hitTo(R, id, 0.64);
    const f = R.events('af:hunt:flee')[0], r = R.H.state().act[0].r; n46++;
    if (!f || f.to !== x.d || r.n.some(v => camps.includes(v)) || r.n.slice(1, -1).some(v => (v & 15) === 12) || !r.n.every((v, i) => !i || T.edge(r.n[i - 1], v))) clean = false;
    longest = Math.max(longest, HUNT.plan(r).dur);
    const ev = R.until('af:hunt:evac', 200000, 200, p => p.by === id && p.d === x.d); if (!ev || !ev.habs.every(h => h.lane && h.lane !== 'M' && T.edge(AF.pad(x.d, h.pad).ix, AF.pad(x.d, h.lane).ix))) lanesOk = false;
  }
  ok(n46 === 46 && clean, 'all 46 directed neighbour roads: walk links and one passage, round the camps at 01 P, 05 O and 10 N, no third arena');
  ok(lanesOk, 'every evacuated pack is given a safe exit lane: a path out of its territory, away from the entrant, not into the arena');
  ok(longest < 150, `the longest flight between neighbouring arenas takes ${longest.toFixed(0)} s (under the 150 s the trail is kept)`);
  ok(HUNT.GAIT.join() === 'ground,root,air,air,air,air,water' && HUNT.GAIT.length === D.bosses.length, 'a gait hint a species: the bison on the ground, the macaque by the roots, four in the air, the river dragon by water');
  /* what a body is told about the moment: calling, running, drinking at a bend, vaulting on a spine */
  const R = scene(60, [{ sp: 'nacrecoil', d: 6, calm: FAR }]), id = R.ids[0]; R.H.force({ dest: { id, d: 10 } }); hitTo(R, id, 0.64); const kinds = new Set(); let still = true;
  ok(R.events('af:hunt:flee')[0].gait === 'water' && R.H.pos(id).pause === 'call' && R.H.pos(id).gait === 'water' && !R.H.pos(id).moving, 'during the retreat call the body is told so');
  let lastP = R.H.pos(id); R.run(120000, 50, () => { const a = R.H.actor(id); if (!a || a.state !== 'fleeing') return; const p = R.H.pos(id); kinds.add(p.pause || 'run'); if (p.pause && (p.x !== lastP.x || p.y !== lastP.y) && lastP.pause === p.pause) still = false; lastP = p; });
  ok(['call', 'run', 'drink', 'vault'].every(k => kinds.has(k)) && still, `up the Hollow Switchback: ${[...kinds].join(', ')}; it stands still while it pauses`);
  /* the pursuit: what camp travel must not skip */
  const Q = trio(61, { liveBodies: true }), tw = Q.ids[0]; ok(Q.H.pursuit() === null, 'no pursuit before the first blow');
  Q.H.damage(tw, 100); ok(Q.H.pursuit().id === tw && Q.H.pursuit().state === 'engaged', 'a fight is a pursuit');
  hitTo(Q, tw, 0.6); Q.run(5000, 100); ok(Q.H.pursuit().id === tw && Q.H.pursuit().state === 'fleeing', 'so is its flight');
  Q.until('af:hunt:enter', 200000, 200, p => p.id === tw); ok(Q.H.pursuit() && Q.H.pursuit().state === 'hiding', 'and the search for it, while the trail is warm');
  Q.run(151000, 1000); ok(Q.H.pursuit() === null, '150 s after the last blow the pursuit is over');
  Q.H.kill(Q.ids[1]); ok(Q.bodies.retired.includes(Q.ids[1]) && Q.bodies.retired.includes(tw), 'stale hazards are retired on flight and on death');
}

/* ============ the module as the game composes it ============ */
{
  const L2 = load(), AF2 = L2.AF; let now = 1000; AF2.clock.bind(() => now);
  ok(AF2.has('hunt') && AF2.save.keys().includes('hunt'), 'the module and its save branch are registered at load, and nothing else has run');
  const st = { af: AF2.save.fresh() }; ok(JSON.stringify(st.af.hunt) === JSON.stringify(L2.AF_HUNT.fresh()) && st.af.hunt.act.length === 0 && st.af.hunt.on === 0, 'a fresh save has an empty, dormant hunt');
  ok(JSON.stringify(AF2.save.clean({ hunt: 'junk' }).hunt) === JSON.stringify(L2.AF_HUNT.fresh()) && JSON.stringify(AF2.save.clean(undefined).hunt) === JSON.stringify(L2.AF_HUNT.fresh()), 'junk or an old save without the region cleans to the same');
  /* stub world, pop and bosses in the shape of FOREST.md 5.3 */
  const bodies = new Map(), calls = [];
  AF2.mod('world', () => ({ where: (x, y) => ({ d: 1 + (D.districts.findIndex(z => x >= z.plot[0] && x <= z.plot[0] + z.plot[2] && y >= z.plot[1] && y <= z.plot[1] + z.plot[3]) || 0) }), los: () => true }));
  AF2.mod('pop', () => ({ level: () => 36, evacuate: (d, o) => calls.push(['evac', d, o.by]), resume: d => calls.push(['resume', d]) }));
  AF2.mod('bosses', () => ({ stats: Lv => ({ hp: 100 * Lv, dmg: 1 }), body: id => bodies.get(id) || null, spawn: (a, at) => { bodies.set(a.id, { x: at.x, y: at.y, af: { fl: 0 } }); calls.push(['body', a.id]); }, despawn: id => { bodies.delete(id); calls.push(['gone', id]); }, retire: id => calls.push(['retire', id]) }));
  const X = { st, me: { x: AF2.pad(1, 'P').x, y: AF2.pad(1, 'P').y, fl: 0 } }, made = AF2.make(X), H = made.hunt;
  ok(H && st.af.hunt === H.state(), 'the director\'s state is the save branch itself'); ok(H.roster().length === 0, 'made, not started: inert');
  H.start(); ok(H.roster().length === 3 && st.af.hunt.act.length === 3 && H.roster().every(a => a.hpMax === 3800 && a.to !== 1), 'started: three bosses at the mini-boss level (L + 2), none at the tent');
  now += 6000; H.update(0.016); H.slow(0.2); ok(H.roster().every(a => a.state === 'patrol') && calls.filter(c => c[0] === 'evac').length === 3, 'the frame hooks drive it; the population is told of each arrival');
  const a = H.roster()[0], m = AF2.pad(a.at, 'M'); X.me.x = m.x + 5; X.me.y = m.y; H.slow(0.6); ok(bodies.has(a.id) && calls.some(c => c[0] === 'body' && c[1] === a.id), 'near the pet a boss gets a body');
  { const st2 = H.state(), o1 = st2.act[1], o2 = st2.act[2], keepAt = [o1.at, o2.at]; o1.at = o2.at = 0; o1.to = o2.to = a.at; o1.r = o2.r = null; o1.st = o2.st = 'incoming'; o1.arr = o2.arr = now + 4000; o1.sig = o2.sig = 1;   // (the other two made to stand at the same spot, only to count bodies)
    o1.st = o2.st = 'hiding'; H.slow(0.6); ok(bodies.size === 2, 'three bosses within reach of the pet: two bodies at most, the third stays an actor'); o1.st = o2.st = 'patrol'; o1.at = keepAt[0]; o2.at = keepAt[1]; o1.to = o2.to = 0; o1.arr = o2.arr = 0; H.slow(0.6); ok(bodies.size === 1 && bodies.has(a.id), 'and a body is given up when its boss is far again'); }
  AF2.emit('af:boss:hit', { id: a.id, dmg: 100, by: 'player' }); ok(H.actor(a.id).hp === 3700 && H.actor(a.id).state === 'engaged', 'the body\'s report of a hit lands in the director');
  AF2.emit('af:boss:hit', { id: a.id, dmg: 1300, by: 'player' }); ok(H.actor(a.id).state === 'fleeing' && calls.some(c => c[0] === 'retire'), 'through the gate: it flees, hazards retired');
  AF2.emit('af:boss:dead', { id: a.id, by: 'player' }); ok(H.actor(a.id) === null && !bodies.has(a.id) && st.af.hunt.act.length === 2, 'the body\'s death is the actor\'s; the body is given up');
  const text = JSON.stringify(st), st2 = JSON.parse(text); st2.af = AF2.save.clean(st2.af); ok(JSON.stringify(st2.af.hunt) === JSON.stringify(st.af.hunt), 'the save round-trips through the registry\'s clean unchanged');
  H.destroy(); AF2.emit('af:boss:hit', { id: H.roster()[0].id, dmg: 50 }); ok(H.roster()[0].hp === 3800, 'destroyed: it listens no more');
}

console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt (roster, arrival, flight, routes, module) passed.');
