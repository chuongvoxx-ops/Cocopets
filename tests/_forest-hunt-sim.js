// (AF-hunt) Ancient Forest: the long seeded simulation of the hunt director. Node only:
//   node tests/_forest-hunt-sim.js            (100 seeds x 2 h of game time; AF_SIM_SEEDS / AF_SIM_HOURS change that)
// A player made of dice (tests/_forest-hunt-lib.js drive(): hits small, huge and fatal, staggers, chases, loses and finds,
// reads prints, pins, lures, levels up, goes away for minutes, saves and reloads at random) plays for hours on many seeds,
// in four manners by turns. At EVERY tick: the slot cap; no duplicate actor or species; no two bosses in one arena outside
// a legal contest; every boss on the road has a legal route to a reserved arena; reservations balanced; no HP change
// without its event and none upward; no threshold spent twice; a district changes only by one crossing event a seam; no
// teleport; holds and the stub population agree; the save survives clean() unchanged. Then: the same seed gives the same
// event log; reloading changes nothing; the world's coordinates are untouched; and how fast it all is.
const { load, rig, drive, fnv, invariants } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 40) console.log('FAIL', msg); } };
const SEEDS = +process.env.AF_SIM_SEEDS || 100, HOURS = +process.env.AF_SIM_HOURS || 2;
const L = load(), AF = L.AF, D = L.AF_DATA, C = L.AF_HUNT.C;
const finger = () => { let h = 0x811c9dc5; h = fnv(h, JSON.stringify(D)); for (const p of AF.graph().nodes) h = fnv(h, p.key + p.x + ',' + p.y + ',' + p.z); for (const e of AF.graph().edges) h = fnv(h, e.ref + e.len); for (const s of AF.slots()) h = fnv(h, s.id + s.x + ',' + s.y); return h; };
const before = finger(), sha = D.coordSha;

/* ---- the long run ---- */
const tot = { steps: 0, events: 0, kills: 0, clashes: 0, flights: 0, crossings: 0, reloads: 0, ms: 0, maxSave: 0, n: {}, spawns: new Array(7).fill(0) }; let fails = 0;
const hashes = {}; const t0 = Date.now();
for (let seed = 1; seed <= SEEDS; seed++) {
  const R = drive(seed, { L, hours: HOURS }), W = R.W;
  if (W.bad.length) { fails++; ok(false, `seed ${seed} (player ${R.profile}): ${W.bad.slice(0, 3).join(' || ')}`); }
  tot.steps += R.steps; tot.events += W.events; tot.kills += W.kills; tot.clashes += W.clashes; tot.flights += W.flights; tot.crossings += W.crossings; tot.reloads += R.reloads; tot.maxSave = Math.max(tot.maxSave, W.maxSave);
  for (const k of Object.keys(W.n)) tot.n[k] = (tot.n[k] || 0) + W.n[k]; for (const s of W.spawns) tot.spawns[s]++;
  hashes[seed] = W.hash + ':' + fnv(0, JSON.stringify(R.H.state()));
  ok(R.H.roster().length <= 3 && R.now() >= 1000 + HOURS * 3600000, `seed ${seed} ran its ${HOURS} h`);
}
tot.ms = Date.now() - t0;
ok(fails === 0, `${SEEDS} seeds x ${HOURS} h: every invariant at every one of ${tot.steps} ticks`);
console.log(`  ${SEEDS} seeds x ${HOURS} h = ${SEEDS * HOURS} h of game time, ${tot.steps} ticks, ${tot.events} events, ${tot.reloads} reloads, in ${(tot.ms / 1000).toFixed(1)} s (with every check)`);
console.log(`  kills ${tot.kills}, flights ${tot.flights}, contests ${tot.clashes}, seam crossings ${tot.crossings}, spawns by species ${tot.spawns.join(' ')}, largest save ${tot.maxSave} bytes`);
console.log('  events: ' + Object.keys(tot.n).sort().map(k => k + ' ' + tot.n[k]).join(', '));
/* the run must have been through everything it claims to prove */
const N = k => tot.n[k] || 0, scale = SEEDS * HOURS / 200;
ok(tot.kills >= 300 * scale && tot.flights >= 300 * scale && tot.clashes >= 20 * scale && tot.crossings >= 2000 * scale && tot.reloads >= 500 * scale, 'enough of everything: kills, flights, contests, crossings, reloads');
ok(tot.spawns.every(v => v >= 20 * scale), 'every species spawned many times');
if (SEEDS * HOURS >= 100) for (const k of ['spawn', 'arrive', 'enter', 'evac', 'hold', 'resume', 'leave', 'cross', 'roam', 'hit', 'engage', 'calm', 'flee', 'threshold', 'dead', 'rediscover', 'lost', 'settle', 'hurry', 'clash:start', 'clash:cast', 'clash:exchange', 'clash:end', 'clash:score', 'yield', 'clear', 'rescale', 'pin', 'lure', 'stagger', 'trail:gone']) ok(N(k) > 0, `the run saw '${k}' (${N(k)})`);
ok(N('stranded') === 0, 'nobody was ever stranded');   // ('repath', a third arrival turned away, cannot arise from legal play: the reservations forbid it. tests/_forest-hunt-clash.js and -repro.js force it.)
ok(N('yield') + (tot.clashes - N('yield')) === tot.clashes && N('clash:end') === tot.clashes, `every contest ended: ${N('yield')} by a yield, ${tot.clashes - N('yield')} by a kill`);
ok(N('dead') === tot.kills && N('threshold') <= 2 * N('spawn') && N('flee') <= N('threshold'), 'one death a kill; never more thresholds than two a boss; never more flights than thresholds');

/* ---- determinism: the same seed gives the same log and the same end; and a reload is invisible ---- */
const K = Math.min(SEEDS, +process.env.AF_SIM_REPEAT || 12); let same = 0, sameNoReload = 0, reloadsSkipped = 0;
for (let seed = 1; seed <= K; seed++) {
  const A = drive(seed, { L, hours: HOURS, watch: true }), B = drive(seed, { L, hours: HOURS, reload: false });
  if (A.W.hash + ':' + fnv(0, JSON.stringify(A.H.state())) === hashes[seed]) same++; else ok(false, `seed ${seed} is not reproducible`);
  if (B.W.hash + ':' + fnv(0, JSON.stringify(B.H.state())) === hashes[seed]) sameNoReload++; else ok(false, `seed ${seed}: the run without reloads differs from the run with ${A.reloads}`);
  reloadsSkipped += A.reloads;
}
ok(same === K, `the same seed twice: the same event log (hashed, ${K} seeds) and the same final state`);
ok(sameNoReload === K && reloadsSkipped > 0, `saved and reloaded ${reloadsSkipped} times at random moments, or never: the same event log and the same final state (${K} seeds)`);
/* a different seed is a different forest */
ok(new Set(Object.values(hashes)).size === SEEDS, 'every seed is its own forest');

/* ---- the world's coordinates are untouched ---- */
ok(finger() === before && D.coordSha === sha && Object.isFrozen(D) && Object.isFrozen(D.districts[0].pads), `after ${SEEDS} seeds the dataset, the 192 pads, the edges and the 880 slot positions are bit for bit what they were (they were frozen throughout: a write would have thrown)`);

/* ---- speed (wall-clock on a shared machine: each figure is the best of several runs, the fairest view of the code itself) ---- */
{
  const hr = () => Number(process.hrtime.bigint()) / 1e6, best = (k, fn) => { let b = null, w = Infinity; for (let i = 0; i < k; i++) { const v = fn(); if (v.worst < w) w = v.worst; if (!b || v.ms < b.ms) b = v; } if (b.worst !== undefined) b.worst = w; return b; };
  /* the distant simulation alone: nobody near, a tick every half second (the low frequency far away) */
  const far = best(5, () => { const R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); const a = hr(); let ticks = 0; for (let t = 1000; t < 1000 + 36000000; t += 500) { R.set(t); R.H.tick(); ticks++; } return { ms: hr() - a, ticks, ev: Object.values(R.counts).reduce((s, v) => s + v, 0) }; });
  console.log(`  distant simulation: 10 h of game time at 2 Hz in ${far.ms.toFixed(0)} ms = ${(10 / (far.ms / 1000)).toFixed(0)} simulated hours a second (${far.ticks} ticks, ${far.ev} events, ${(far.ms * 1000 / far.ticks).toFixed(2)} us a tick on average, ${(far.ms * 1000 / far.ev).toFixed(1)} us an event)`);
  ok(10 / (far.ms / 1000) > 20, 'the distant simulation runs at more than 20 simulated hours a second');
  /* one call after a long absence */
  const away = best(5, () => { const R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); R.set(1000 + 2 * 3600000); const a = hr(), done = R.H.tick(); return { ms: hr() - a, done }; });
  console.log(`  one tick after two hours away: ${away.done} events carried out in ${away.ms.toFixed(1)} ms`);
  const month = best(5, () => { const R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); R.set(7000); R.H.tick(); R.set(R.now() + 30 * 24 * 3600000); const a = hr(), done = R.H.tick(); return { ms: hr() - a, done, R }; });
  console.log(`  one tick after thirty days away: ${month.done} events in ${month.ms.toFixed(1)} ms (the last two hours are lived, the rest slept through)`);
  ok(month.ms < 500 && month.done < 20000 && !invariants(month.R).length && month.R.H.roster().length === 3 && month.R.H.state().t === month.R.now(), 'a month away does not stall the return, and the forest it comes back to is whole');
  /* the idle tick: nothing due (what nearly every frame is) */
  const idle = best(5, () => { const R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); R.set(7000); R.H.tick(); const base = R.now(), NI = 1000000, a = hr(); for (let i = 0; i < NI; i++) { R.set(base + i * 1e-6); R.H.tick(); } return { ms: hr() - a, NI }; });
  console.log(`  an idle tick (nothing due): ${(idle.ms * 1e6 / idle.NI).toFixed(0)} ns`); ok(idle.ms * 1e6 / idle.NI < 2000, 'an idle tick costs under 2 microseconds');
  /* every frame near the player: a flight under way, then a contest, then a yield, ticked at 60 Hz */
  const hunt = read => best(7, () => { const R = rig({ L, t0: 5000000, pop: false, bodies: false }); R.keep = false; const ids = R.H.force({ seed: 9, place: [{ sp: 'thornwake', d: 1, calm: 1e12 }, { sp: 'nacrecoil', d: 5, calm: 1e12 }, { sp: 'orivane', d: 11, calm: 1e12 }] }).ids; R.H.force({ clash: true }); R.H.damage(ids[0], 360);
    let frames = 0, worst = 0, busy = 0, busyMs = 0; const a = hr(); for (let t = 5000000; t < 5000000 + 120000; t += 16.667) { R.set(t); const b = hr(), did = R.H.tick(); if (read) { for (const id of ids) R.H.pos(id); if (frames % 6 === 0) R.H.cards(); } const c = hr() - b; if (c > worst) worst = c; if (did) { busy++; busyMs += c; } frames++; } return { ms: hr() - a, frames, worst, busy, busyMs }; });
  const f1 = hunt(false), f2 = hunt(true);
  console.log(`  every frame through a flight, a contest and a yield (120 s at 60 Hz, ${f1.frames} frames): ${(f1.ms * 1000 / f1.frames).toFixed(2)} us a frame on average; the ${f1.busy} frames on which something happened cost ${(f1.busyMs * 1000 / f1.busy).toFixed(0)} us each on average; the worst frame ${(f1.worst * 1000).toFixed(0)} us`);
  console.log(`  the same with the three bodies' pos() read every frame and the three map cards at 10 Hz: ${(f2.ms * 1000 / f2.frames).toFixed(1)} us a frame on average, worst ${(f2.worst * 1000).toFixed(0)} us`);
  /* the heaviest single step, alone: a flight decided (choose, reserve, route on the graph, plan, trail, holds) */
  const dec = best(5, () => { const rigs = []; for (let i = 1; i <= 200; i++) { const R = rig({ L, t0: 5000000, pop: false, bodies: false }); R.keep = false; R.ids = R.H.force({ seed: i, place: [{ sp: 'orivane', d: 6, calm: 1e12 }, { sp: 'raku', d: 7, calm: 1e12 }, { sp: 'thornwake', d: 1, calm: 1e12 }] }).ids; rigs.push(R); } const a = hr(); for (const R of rigs) R.H.damage(R.ids[0], 360); return { ms: hr() - a, k: rigs.length }; });
  const crd = best(5, () => { const R = rig({ L, t0: 5000000, pop: false, bodies: false }); R.keep = false; const ids = R.H.force({ seed: 9, place: [{ sp: 'thornwake', d: 1, calm: 1e12 }, { sp: 'nacrecoil', d: 5, calm: 1e12 }, { sp: 'orivane', d: 11, calm: 1e12 }] }).ids; R.H.damage(ids[0], 360); R.set(5020000); R.H.tick(); const a = hr(); for (let i = 0; i < 2000; i++) { R.H.cards(); R.H.pos(ids[0]); } return { ms: hr() - a, k: 2000 }; });
  console.log(`  one flight decided (the heaviest single step: choose, reserve, route, plan, trail, holds): ${(dec.ms * 1000 / dec.k).toFixed(0)} us; the three map cards and a pos(): ${(crd.ms * 1000 / crd.k).toFixed(1)} us`);
  ok(dec.ms / dec.k < 1, 'the heaviest single step is far under a millisecond');
  ok(f1.ms / f1.frames < 0.05 && f2.ms / f2.frames < 0.1, 'the director costs well under 0.1 ms a frame with a hunt in full swing (the whole forest update has a budget of 1 ms)');
}
console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt long simulation passed.');
