// (AF-hunt) Ancient Forest: the long seeded simulation of the hunt director. Node only:
//   node tests/_forest-hunt-sim.js            (100 seeds x 2 h of game time; AF_SIM_SEEDS / AF_SIM_HOURS change that)
// A player made of dice (tests/_forest-hunt-lib.js drive(): hits small, huge and fatal, staggers, chases, loses and finds,
// reads prints, pins, lures, levels up, goes away for minutes, saves and reloads at random) plays for hours on many seeds,
// in four manners by turns. At EVERY tick: the slot cap; no duplicate actor or species; no two bosses in one arena outside
// a legal contest; every boss on the road has a legal route to a reserved arena; reservations balanced; no HP change
// without its event and none upward; no threshold spent twice; a district changes only by one crossing event a seam; no
// teleport; holds and the stub population agree; the save survives clean() unchanged. Then: the same seed gives the same
// event log; reloading changes nothing; the world's coordinates are untouched; and how fast it all is.
const { load, rig, drive, fnv } = require('./_forest-hunt-lib.js');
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
for (const k of ['spawn', 'arrive', 'enter', 'evac', 'hold', 'resume', 'leave', 'cross', 'roam', 'hit', 'engage', 'calm', 'flee', 'threshold', 'dead', 'rediscover', 'lost', 'settle', 'hurry', 'clash:start', 'clash:cast', 'clash:exchange', 'clash:end', 'clash:score', 'yield', 'clear', 'rescale', 'pin', 'lure', 'stagger', 'trail:gone']) ok(N(k) > 0, `the run saw '${k}' (${N(k)})`);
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

/* ---- speed ---- */
{
  const hr = () => Number(process.hrtime.bigint()) / 1e6;
  /* the distant simulation alone: nobody near, a tick every half second (the low frequency far away) */
  let R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); let a = hr(), ticks = 0; const H10 = 10 * 3600000;
  for (let t = 1000; t < 1000 + H10; t += 500) { R.set(t); R.H.tick(); ticks++; } let ms = hr() - a; const ev10 = Object.values(R.counts).reduce((s, v) => s + v, 0);
  console.log(`  distant simulation: 10 h of game time at 2 Hz in ${ms.toFixed(0)} ms = ${(10 / (ms / 1000)).toFixed(0)} simulated hours a second (${ticks} ticks, ${ev10} events, ${(ms * 1000 / ticks).toFixed(2)} us a tick on average)`);
  ok(10 / (ms / 1000) > 20, 'the distant simulation runs at more than 20 simulated hours a second');
  /* one call after a long absence */
  R = rig({ L, t0: 1000, pop: false, bodies: false }); R.keep = false; R.H.enter({ d: 1, seed: 77 }); R.set(1000 + 2 * 3600000); a = hr(); const done = R.H.tick(); ms = hr() - a;
  console.log(`  one tick after two hours away: ${done} events carried out in ${ms.toFixed(1)} ms`);
  R.set(R.now() + 30 * 24 * 3600000); a = hr(); const done2 = R.H.tick(); ms = hr() - a; console.log(`  one tick after thirty days away: ${done2} events in ${ms.toFixed(1)} ms (the last two hours are lived, the rest slept through)`); ok(ms < 500 && done2 < 20000, 'a month away does not stall the return');
  /* the idle tick: nothing due (what nearly every frame is) */
  R.set(R.now() + 1); R.H.tick(); const base = R.now(); a = hr(); const NI = 2000000; for (let i = 0; i < NI; i++) { R.set(base + i * 1e-6); R.H.tick(); } ms = hr() - a; const idle = ms * 1e6 / NI;
  console.log(`  an idle tick (nothing due): ${idle.toFixed(0)} ns`); ok(idle < 2000, 'an idle tick costs under 2 microseconds');
  /* every frame near the player: a flight under way, then a contest, ticked at 60 Hz with the reader calls a frame makes */
  R = rig({ L, t0: 5000000, pop: false, bodies: false }); R.keep = false; const ids = R.H.force({ seed: 9, place: [{ sp: 'thornwake', d: 1, calm: 1e12 }, { sp: 'nacrecoil', d: 5, calm: 1e12 }, { sp: 'orivane', d: 11, calm: 1e12 }] }).ids; R.H.force({ clash: true }); R.H.damage(ids[0], 360);
  let frames = 0, worst = 0; a = hr(); for (let t = 5000000; t < 5000000 + 120000; t += 16.667) { R.set(t); const b = hr(); R.H.tick(); const c = hr() - b; if (c > worst) worst = c; frames++; } ms = hr() - a;
  console.log(`  every frame through a flight, a contest and a yield (120 s at 60 Hz): ${(ms * 1000 / frames).toFixed(2)} us a frame on average, worst frame ${(worst * 1000).toFixed(0)} us`);
  ok(ms / frames < 0.05, 'the director costs under 0.05 ms a frame with a hunt in full swing (budget: 1 ms for the whole forest update)');
  frames = 0; a = hr(); for (let t = R.now(); t < 5000000 + 240000; t += 16.667) { R.set(t); R.H.tick(); for (const id of ids) R.H.pos(id); R.H.cards(); frames++; } ms = hr() - a;
  console.log(`  the same with three pos() and the three map cards read every frame: ${(ms * 1000 / frames).toFixed(1)} us a frame`);
}
console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt long simulation passed.');
