// (AF-pop, W3) Ancient Forest: the population's rules. Node only:   node tests/_forest-pop.js
//   the 880 home slots as the survey gives them (67..80 a district, 12 groups a district, species, counts, ids);
//   the level L (the brief's rounding; [10, 30, 50] -> 36); kills that pay exactly once; respawn at 90 s + the slot's stagger
//   on absolute clock times, deferred and retried in small groups with the due time kept; save and reload mid-fight; a clock
//   or a save rolled back; the census of 880 under evacuation with the REAL hunt director driving; a long seeded simulation
//   with invariants (no slot alive twice, due times never move, the census constant, transactions unique).
process.env.AF_SURVEY = '1';   /* (the rules on the survey's own 880 slots; the crowd on top of them: _forest-crowd-rules.js) */
const { load, rig } = require('./_forest-pop-lib');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } return !!c; };
const J = v => JSON.stringify(v);

/* ---- 1. the slots ---- */
{ const R = rig(), { AF, D, P } = R, T = P.T(), c = R.core.census();
  ok(AF.slots().length === 880 && c.total === 880 && c.alive === 880 && c.away === 0, 'the census: 880 slots, all alive, none away');
  const per = D.districts.map(z => c.here[z.id]); ok(Math.min(...per) === 67 && Math.max(...per) === 80 && per.reduce((a, b) => a + b, 0) === 880, `67..80 a district (${per.join(' ')})`);
  ok(J(per) === J(D.districts.map(z => z.pop)), 'each district holds what the survey says (districts[].pop)');
  let good = true, ids = new Set(); for (const z of D.districts) { if (z.habitats.length !== 12) good = false; for (const h of z.habitats) { const p = R.core.pack(h.ix); if (!p || p.n !== h.slots.length || p.sp !== h.sp || p.id !== h.id || p.d !== z.id || p.state !== 'home' || p.alive !== h.slots.length) good = false;
    h.slots.forEach((s, i) => { const ix = h.s0 + i, r = R.core.slot(ix); ids.add(r.id); if (r.id !== h.id + '-' + String(i + 1).padStart(2, '0') || r.hab !== h.ix || r.refill !== s[2] * 1000 || s[2] < 90 || s[2] > 114 || AF.slotIx(r.id) !== ix) good = false; }); } }
  ok(good && ids.size === 880, '12 groups a district, each with the survey\'s species and count; slot ids are the survey\'s (habitat-NN), refill 90 s + a fixed 0..24 s');
  ok(T.habs.length === 144 && T.habs.every((H, i) => H.ix === i), '144 pack territories, indexed as the survey\'s habitats');
  ok(J(P.C.PASS) === J([1, 4, 5]) && R.core.pack(0).live && !R.core.pack(D.districts[1].habitats[0].ix).live, 'pass 1: districts 01, 04 and 05 have bodies; the rest are records'); }

/* ---- 2. the level ---- */
{ const { P } = rig(), lv = P.level;
  ok(lv([10, 30, 50]) === 36, '[10, 30, 50] -> 36');
  ok(lv([50, 10, 30]) === 36 && lv([30]) === 30 && lv([1]) === 1, 'order does not matter; one pet is its own level');
  ok(lv([10, 20]) === 17, '[10, 20]: 0.7 x 15 + 0.3 x 20 = 16.5 -> 17 (half rounds up)');
  ok(lv([1, 2]) === 2 && lv([3, 4, 5, 6]) === 5 && lv([7, 7, 7, 7]) === 7, '[1, 2] -> 2 (1.65), [3, 4, 5, 6] -> 5 (4.95), [7, 7, 7, 7] -> 7');
  ok(lv([200, 200, 200]) === 200 && lv([250, 250]) === 200 && lv([]) === 1 && lv([0, null, 12]) === 12, 'clamped to the live range 1..200; empty slots are not levels');
  ok(lv([10, 30, 50, 1]) === 29, 'a fainted or weak member still counts: [1, 10, 30, 50] -> 29 (0.7 x 20 + 0.3 x 50)');
  const R = rig(); R.core.setLevel([10, 30, 50]); const ev = R.log.filter(e => e[0] === 'af:level');
  ok(R.core.level() === 36 && ev.length === 1 && ev[0][1].L === 36 && ev[0][1].was === 0, 'setLevel says af:level { L: 36, was } once'); R.core.setLevel([50, 30, 10]); ok(R.log.filter(e => e[0] === 'af:level').length === 1, 'and nothing when L has not changed');
  ok(P.floorOf(36) === 18 && P.floorOf(1) === 1 && P.floorOf(100) === 50 && P.floorOf(200) === 120, 'the floor of a level is the Tower\'s own link (2 levels a floor to 100, then to 200 at the top)'); }

/* ---- 3. kills: exactly once ---- */
{ const R = rig({ t0: 50000 }), c = R.core, ix = 3, s = c.slot(ix);
  const tx = c.kill(ix, 0, { x: 1, y: 2, z: 5, fl: 0 }); const dead = R.log.filter(e => e[0] === 'af:pop:dead');
  ok(tx === 'pk3g0' && dead.length === 1, 'a kill returns its transaction and says af:pop:dead once');
  const p = dead[0][1]; ok(p.tx === tx && p.slot === 3 && p.id === 'AF01-A-04' && p.sp === 0 && p.mon === 'afbrinebuck' && p.part === 'Antler chip' && p.d === 1 && p.x === 1 && p.y === 2 && p.z === 5 && p.fl === 0 && p.gen === 0 && p.seq === 1 && p.due === 50000 + s.refill, 'the event carries species, slot id, position, floor, the transaction, the serial and the due time');
  ok(R.log.filter(e => e[0] === 'af:kill').length === 1, 'af:kill (the architecture\'s name) goes out with it');
  ok(c.kill(ix, 0) === null && c.kill(ix) === null && c.stats.lastReject === 'dead', 'the same slot cannot be killed again: a second call, a double tap, pays nothing');
  ok(c.kill(4, 7) === null && c.stats.lastReject === 'stale', 'a body of another life (a stale callback) cannot kill its slot');
  ok(c.kill(-1) === null && c.kill(880) === null && c.kill(1.5) === null, 'nor can a slot that does not exist');
  ok(R.log.filter(e => e[0] === 'af:pop:dead').length === 1 && c.census().alive === 879 && c.state().n === 1, 'one kill counted');
  ok(c.state().s.length === 3 && c.state().s[0] === 3 && c.state().s[1] === 50000 + s.refill, 'the save branch already holds it when the event goes out');
  let seen = null; const R2 = rig(); R2.listeners.push((nm, q) => { if (nm === 'af:pop:dead') seen = J(R2.core.state().s); }); R2.core.kill(10, 0); ok(seen && JSON.parse(seen)[0] === 10, '(checked from inside the listener: the grant can save at once)'); }

/* ---- 4. respawn: timing, deferral, small groups ---- */
{ const R = rig({ t0: 1000 }), c = R.core, ix = 20, refill = c.slot(ix).refill; c.kill(ix, 0); const due = 1000 + refill;
  R.set(due - 1); ok(c.tick() === 0 && c.isDead(ix), 'one millisecond early: still defeated');
  R.set(due); ok(c.tick() === 1 && !c.isDead(ix) && c.genOf(ix) === 1 && c.hpOf(ix) === 1, 'at its due time (90 s + its stagger) it is back, a new life, whole');
  const a = R.log.filter(e => e[0] === 'af:pop:arrive'); ok(a.length === 1 && a[0][1].slot === ix && a[0][1].due === due && a[0][1].late === 0 && a[0][1].gen === 1, 'af:pop:arrive says so, once');
  ok(c.kill(ix, 0) === null && c.kill(ix, 1) === 'pk20g1', 'the old life\'s body cannot kill the new life; the new life\'s kill has a new transaction');
  /* deferral: in sight, near, in a hitbox */
  for (const why of ['sight', 'near', 'hitbox']) { const R3 = rig({ t0: 0 }), c3 = R3.core; c3.kill(7, 0); const d3 = c3.slot(7).dueAt; let asked = 0; R3.gate = () => { asked++; return why; };
    R3.run(d3 + 9000, 250); ok(c3.isDead(7) && c3.slot(7).dueAt === d3 && asked >= 4 && asked <= 6, `deferred (${why}): not back, the due time unchanged, asked again every 2 s (${asked} times in 9 s)`);
    R3.gate = null; R3.run(2000, 250); const e = R3.log.filter(q => q[0] === 'af:pop:arrive')[0]; ok(!c3.isDead(7) && e && e[1].due === d3 && e[1].late > 9000 && e[1].late <= 11250, `then it arrives within 2 s of the way being clear, its original due time on the event (late ${e && e[1].late} ms)`); ok(c3.stats.deferred[why] === asked, 'and the deferrals are counted by reason'); }
  /* small groups: a whole pack due at once comes back three at a time */
  { const R4 = rig({ t0: 0 }), c4 = R4.core, H = R4.P.T().habs[9]; for (let i = 0; i < H.n; i++) c4.kill(H.s0 + i, 0); R4.set(200000); const first = c4.tick(); ok(H.n === 7 && first === 3 && c4.aliveIn(9) === 3, 'a pack of seven all due: three arrive');
    R4.set(201999); ok(c4.tick() === 0, 'none more inside 2 s'); R4.set(202000); ok(c4.tick() === 3 && c4.aliveIn(9) === 6, 'three more after 2 s'); R4.set(204000); ok(c4.tick() === 1 && c4.aliveIn(9) === 7, 'and the last'); }
  /* during evacuation */
  { const R5 = rig({ t0: 0 }), c5 = R5.core; c5.kill(0, 0); c5.hold({ hab: 0, on: true, delay: 0, refuge: [10, -24], by: 'x1', t: 0 }); R5.run(200000, 500); ok(c5.isDead(0) && c5.stats.deferred.evac > 10, 'a slot of a held pack does not return while the hold lasts');
    const d5 = c5.slot(0).dueAt; c5.hold({ hab: 0, on: false }); R5.run(500, 250); ok(!c5.isDead(0) && d5 === R5.P.T().refill[0], 'and returns as the pack comes home, its due time never moved'); } }

/* ---- 5. save and reload mid-fight; a rolled back save; a rolled back clock ---- */
{ const R = rig({ t0: 10000 }), c = R.core; c.setLevel([10, 30, 50]); c.kill(5, 0); c.hurt(6, 0.4); c.hurt(7, 0.999); c.kill(100, 0); R.set(10000 + 120000); c.tick(); c.kill(5, 1); c.flush();
  const before = J(c.state()), size = before.length; const c2 = R.reload();
  ok(J(c2.state()) === before, 'the branch survives JSON and sanitize unchanged');
  ok(c2.isDead(5) && c2.genOf(5) === 1 && c2.slot(5).dueAt === c.slot(5).dueAt && Math.abs(c2.hpOf(6) - 0.4) < 1e-9 && !c2.isDead(100) && c2.genOf(100) === 1 && c2.level() === 36 && c2.state().n === 3, 'after a reload: the defeated slot, its due time and generation; the hurt slot at 40%, not healed; the level; the kill serial');
  ok(c2.kill(5, 1) === null, 'a slot killed before the save cannot be killed again after it');
  ok(c2.kill(6, 0) === 'pk6g0', 'the hurt one can');
  /* a save rolled back to before a kill: the same life gives the same transaction id, so the economy's ledger refuses it twice */
  const R2 = rig({ t0: 500 }), snap = J(R2.core.state()); const txA = R2.core.kill(42, 0); R2.mk(R2.P.clean(JSON.parse(snap))); const txB = R2.core.kill(42, 0);
  ok(txA === txB && txA === 'pk42g0', 'a save rolled back to before a kill: the kill repeats with the SAME transaction id (the ledger pays it once)');
  /* a clock rolled back under a live state: nothing arrives twice, nothing is stranded */
  const R3 = rig({ t0: 1e6 }), c3 = R3.core; for (let i = 0; i < 40; i++) c3.kill(i, 0); const due0 = c3.slot(0).dueAt; R3.set(2e5); c3.tick();
  ok(c3.stats.mended === 40 && c3.slot(0).dueAt === 2e5 + c3.slot(0).refill && c3.slot(0).dueAt < due0, 'the clock set back 800 s: every due time is brought to one refill from now (never further away than a refill)');
  let arr = 0; R3.listeners.push(nm => { if (nm === 'af:pop:arrive') arr++; }); R3.run(130000, 250); R3.set(1e5); R3.core.tick(); R3.run(400000, 250);
  ok(arr === 40 && c3.census().alive === 880, 'each of the 40 comes back exactly once, however the clock moves');
  /* a save from a later clock loaded under an earlier one */
  const R4 = rig({ t0: 9e8 }); R4.core.kill(1, 0); const sv = JSON.parse(J(R4.core.state())); const R5 = rig({ t0: 1000, state: R4.P.clean(sv) });
  ok(R5.core.isDead(1) && R5.core.slot(1).dueAt === 1000 + R5.core.slot(1).refill && R5.core.stats.mended === 1, 'a save whose clock is ahead of this one: the slot waits one refill, not a week');
  /* junk */
  const cl = R.P.clean({ t: 'x', n: -4, L: 999, g: 'zz', s: [5, 100, 0, 5, 200, 0, 9999, 1, 1, 7, -1, 5, 8, 0, 400, 9, 0, 1000, 'a', 1, 1] });
  ok(cl.t === 0 && cl.n === 0 && cl.L === 200 && cl.g === '' && J(cl.s) === J([5, 100, 0, 8, 0, 400]), 'a damaged branch is cleaned: bad rows dropped, one row a slot'); ok(J(R.P.clean(undefined)) === J(R.P.fresh()), 'an old save has no branch: a fresh one');
  console.log(`  the branch with 3 slots out of the ordinary: ${size} bytes; with all 880 generations counted: ${J(R3.core.state()).length} bytes`); }

/* ---- 6. engaged packs: the level snapshot ---- */
{ const R = rig(), c = R.core; c.setLevel(20); ok(c.engage(3) && c.pack(3).state === 'engaged' && c.levelOf(3) === 20, 'a roused pack is engaged at the level of that moment');
  c.setLevel(44); ok(c.levelOf(3) === 20 && c.levelOf(4) === 44 && c.level() === 44, 'the level changes: the engaged pack keeps its snapshot, idle packs follow at once');
  ok(!c.engage(3), 'engaging twice is once'); ok(c.calm(3) && c.levelOf(3) === 44 && c.pack(3).state === 'home', 'calmed (a safe disengagement): it takes the party\'s level');
  ok(R.log.filter(e => e[0] === 'af:pack:aggro').length === 1 && R.log.filter(e => e[0] === 'af:pack:calm').length === 1, 'af:pack:aggro and af:pack:calm, once each');
  c.hurt(30, 0.37); c.setLevel(60); ok(Math.abs(c.hpOf(30) - 0.37) < 1e-9, 'a level change heals nothing: the HP fraction is kept'); }

/* ---- 7. evacuation under the real hunt director ---- */
{ const R = rig({ hunt: true, t0: 1000 }), c = R.core, H = R.H, T = R.P.T();
  const res = H.force({ place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }); R.run(1000, 250);
  ok(res && res.ids && res.ids.filter(Boolean).length === 3, 'the director places Thornwake at 01, Nacrecoil at 05, Orivane at 11');
  const held0 = H.holds().map(h => h.hab).sort((a, b) => a - b), away0 = T.habs.filter(q => c.pst(q.ix) !== 0).map(q => q.ix);
  ok(held0.length > 0 && J(held0) === J(away0), `the packs the director holds are exactly the packs that are not at home (${held0.length} territories)`);
  let cs = c.census(); ok(cs.total === 880 && cs.away === held0.reduce((a, h) => a + T.habs[h].n, 0) && cs.alive === 880, `census: 880 = ${cs.away} in refuges + the rest at home; nobody lost`);
  ok(D12(cs.here).every((v, i) => v <= R.D.districts[i].pop), 'no district holds more than its own slots: an evacuated pack is never counted next door');
  /* timers and HP under evacuation */
  const hab = held0[0], Hh = T.habs[hab], free = T.habs.find(q => c.pst(q.ix) === 0 && q.d === Hh.d);
  ok(c.kill(Hh.s0, 0) === null && c.stats.lastReject === 'away', 'a pack in its refuge cannot be killed (it has no body)');
  /* drive a flight: damage the boss at 01 past 65% and let the forest run; check every tick */
  const act = H.roster().find(a => a.d === 1); c.kill(free.s0, 0); c.hurt(free.s0 + 1, 0.5); const dueFree = c.slot(free.s0).dueAt;
  H.damage(act.id, act.hpMax * 0.36, { by: 'player' });
  let worst = '', evs = 0, maxAway = 0, ticks = 0, flightSeen = false; const startAt = new Map();
  R.listeners.push((nm, p) => { if (nm === 'af:evac:start') { evs++; startAt.set(p.hab, p); } if (nm === 'af:hunt:flee') flightSeen = true; });
  R.run(600000, 250, () => { ticks++; const q = c.census(); if (q.total !== 880) worst = 'census ' + q.total; maxAway = Math.max(maxAway, q.away);
    for (const h of H.holds()) if (c.pst(h.hab) === 0) worst = 'held pack at home ' + h.key;
    for (const q2 of T.habs) if (c.pst(q2.ix) !== 0 && !H.held(q2.ix)) worst = 'pack away without a hold ' + q2.key; });
  ok(!worst && ticks === 2400, `ten minutes with a boss fleeing 01: every tick the census is 880 and held == not at home (${worst || 'clean'}; ${evs} evacuations, at most ${maxAway} slots away at once)`);
  ok(flightSeen || R.log.some(e => e[0] === 'af:hunt:flee'), 'the boss did flee (the 65% threshold)');
  ok(Array.from(startAt.values()).every(p => p.delay >= 0 && p.delay < 2000 && p.at - p.t === p.delay), 'every evacuation starts inside the director\'s 2 s stagger');
  ok(R.adapter.evac.length >= 1 && R.adapter.evac.every(e => e.n > 0), 'the director called pop.evacuate with the lanes');
  const backs = R.log.filter(e => e[0] === 'af:evac:back'), dones = R.log.filter(e => e[0] === 'af:evac:done');
  ok(backs.length > 0 && dones.length >= backs.length - held0.length, `packs came home when their holds ended (${dones.length} left, ${backs.length} returned)`);
  /* the resume: 15 s after the last threat leaves, in waves */
  const leave = R.log.filter(e => e[0] === 'af:hunt:leave' && e[1].from === 1)[0], back1 = backs.filter(e => e[1].d === 1).map(e => e[1].t).sort((a, b) => a - b);
  if (ok(!!leave && back1.length > 0, 'district 01 was left and its packs resumed')) { const gap = back1[0] - leave[1].t, spread = back1[back1.length - 1] - back1[0]; ok(gap >= 15000 && gap <= 16000, `the first wave comes home 15 s after the boss has left (${gap} ms)`); ok(new Set(back1).size > 1 || back1.length === 1, `in waves (${new Set(back1).size} waves over ${spread} ms)`); }
  ok(Math.abs(c.hpOf(free.s0 + 1) - 0.5) < 1e-9 && (c.slot(free.s0).dueAt === dueFree || !c.isDead(free.s0)), 'a hurt slot is as hurt as it was and a defeated slot\'s timer is what it was, through it all');
  /* save in the middle of an evacuation, reload: the same packs are away, nobody counted twice */
  const R2 = rig({ hunt: true, t0: 1000 }); R2.H.force({ place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }); R2.run(3000, 250); R2.core.kill(700, 0);
  const awayB = R2.P.T().habs.filter(q => R2.core.pst(q.ix) !== 0).map(q => q.ix); R2.reload(); const awayA = R2.P.T().habs.filter(q => R2.core.pst(q.ix) !== 0).map(q => q.ix), c2 = R2.core.census();
  ok(awayB.length > 0 && J(awayB) === J(awayA) && c2.total === 880 && c2.alive === 879 && R2.core.isDead(700), 'saved and reloaded mid-evacuation: the same packs away, 880 counted, the defeated slot still defeated');
  const d0 = R2.core.displaced(); ok(d0.length === awayA.length && d0.every(q => q.refuge && q.by && Array.isArray(q.found)), 'displaced(): each pack that is away, its refuge, who drove it out and where its kind can still be found');
  ok(R2.core.where(0).length > 0 && !R2.core.where(0).some(d => !R2.P.C.PASS.includes(d)), 'where(species): the districts with a living pack at home (pass 1: of 01, 04, 05)'); }
function D12(here) { return here.slice(1); }

/* ---- 8. a long seeded simulation with invariants ---- */
{ const HOURS = +(process.env.HOURS || 6), R = rig({ hunt: true, t0: 5000, seed: 77 }); R.keep = false; let c = R.core; const T = R.P.T(), rnd = require('./_forest-pop-lib').seeded(4242);
  R.H.enter({ d: 1 });
  const lives = new Int32Array(880), dueAt = new Float64Array(880), txs = new Set(); let kills = 0, arrivals = 0, reloads = 0, worst = '', early = 0, heldArr = 0, dupTx = 0, moved = 0, blocked = 0, maxDead = 0, lvl = 0;
  const flag = s => { if (!worst) worst = s; };
  R.listeners.push((nm, p) => {
    if (nm === 'af:pop:dead') { kills++; if (txs.has(p.tx)) dupTx++; txs.add(p.tx); if (lives[p.slot] !== 0) flag('killed while not alive ' + p.id); lives[p.slot] = 1; dueAt[p.slot] = p.due; if (p.due !== p.t + T.refill[p.slot]) flag('due is not now + refill'); }
    if (nm === 'af:pop:arrive') { arrivals++; if (lives[p.slot] !== 1) flag('arrived while alive ' + p.id); lives[p.slot] = 0; if (p.t < p.due) early++; if (p.due !== dueAt[p.slot]) moved++; if (R.H.heldSlot(p.slot)) heldArr++; }
    if (nm === 'af:level') lvl++; });
  R.gate = () => (rnd() < 0.25 ? ['sight', 'near', 'hitbox'][Math.floor(rnd() * 3)] : null);
  let step = 0;
  R.run(HOURS * 3600000, 500, now => { step++;
    /* the player: kills something alive in a pack at home now and then, hurts something, changes level, hits a boss */
    for (let k = 0; k < 2; k++) if (rnd() < 0.2) { const ix = Math.floor(rnd() * 880); if (!c.isDead(ix) && c.pst(T.sh[ix]) !== 3) { c.kill(ix, c.genOf(ix)); } else if (c.kill(ix, c.genOf(ix)) !== null) flag('a kill that should not have been'); else blocked++; }
    if (rnd() < 0.05) { const ix = Math.floor(rnd() * 880); c.hurt(ix, 0.1 + rnd() * 0.8); }
    if (rnd() < 0.002) c.setLevel(1 + Math.floor(rnd() * 200));
    if (rnd() < 0.004) { const a = R.H.roster(); if (a.length) { const b = a[Math.floor(rnd() * a.length)]; R.H.damage(b.id, b.hpMax * (0.05 + rnd() * 0.3), { by: 'player' }); } }
    if (rnd() < 0.0008) { const d = c.deadList().length; c = R.reload(); reloads++; if (c.deadList().length !== d) flag('a reload changed the number of defeated slots'); }
    if (step % 20 === 0) { const q = c.census(); if (q.total !== 880) flag('census ' + q.total); let dn = 0; for (let ix = 0; ix < 880; ix++) { const dd = c.isDead(ix); if (dd) dn++; if (dd !== (lives[ix] === 1)) flag('record and history disagree on ' + ix); if (dd && c.slot(ix).dueAt !== dueAt[ix]) flag('a due time moved while waiting: ' + ix); }
      if (q.dead !== dn) flag('census dead'); maxDead = Math.max(maxDead, dn); for (const h of R.H.holds()) if (c.pst(h.hab) === 0) flag('held pack at home'); }
  });
  ok(!worst, `${HOURS} h of forest time in 0.5 s steps under the real director (${kills} kills, ${arrivals} returns, ${reloads} save/reload, ${lvl} level changes, ${blocked} refused kills, at most ${maxDead} defeated at once): ${worst || 'every invariant held'}`);
  ok(kills > 1000 && arrivals > 1000 && reloads > 5, 'the run did exercise kills, returns and reloads');
  ok(dupTx === 0 && txs.size === kills, 'every kill has its own transaction id');
  ok(early === 0, 'no slot ever came back before its due time'); ok(moved === 0, 'no due time ever moved between a defeat and its return'); ok(heldArr === 0, 'no slot ever came back into a held territory');
  ok(c.census().total === 880, 'the census is 880 at the end'); }

console.log(bad ? `${bad} of ${n} FAILED` : `forest pop: ${n} checks passed`);
process.exit(bad ? 1 : 0);
