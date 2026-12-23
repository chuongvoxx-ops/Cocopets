// (AF-hunt) Ancient Forest: dominance, the contest of two mini-bosses over one arena (src/js/30h-forest-hunt.js).
// Node only:   node tests/_forest-hunt-clash.js
// Two at most, the district locked and the loser's corridor reserved first, a 1.5 s display, exchanges at 0, 4 and 8 s with
// real species moves, one heavy at a time, the scoring, the 4% cap, the tie-breaks, the yield and its trail, the exposed
// winner and its deferred retreat, kills first, no loot, and one resolution a cast whether it was seen or not.
const { load, rig, invariants } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 60) console.log('FAIL', msg); } };
const inv = (R, msg) => { const b = invariants(R); ok(!b.length, `${msg}: ${b.slice(0, 3).join(' | ')}`); };
const L = load(), AF = L.AF, D = L.AF_DATA, HUNT = L.AF_HUNT, C = HUNT.C, T = HUNT.topo(), G = AF.graph();
const M = d => (d - 1) * 16 + 12, FAR = 1e12;
const PLACE = [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }];
/* Thornwake (01) is driven through its first gate and sent at Nacrecoil (05); the test stops as the contest starts */
function duel(seed, o) {
  o = o || {}; const R = rig(Object.assign({ L, t0: 5000000, liveBodies: !!o.live }, o.rig)); if (o.live) R.bodies.all = true;
  R.ids = R.H.force({ seed, place: o.place || PLACE }).ids; const [tw, nc] = R.ids; R.tw = tw; R.nc = nc; R.ov = R.ids[2];
  R.H.force({ clash: true, exit: o.exit === undefined ? 4 : o.exit }); R.H.damage(tw, 360); R.start = R.until('af:hunt:clash:start', 200000, 50); return R;
}
/* play a contest with bodies: `answer(cast)` is what the body reports for each cast it was handed (null: it reports nothing) */
function play(R, answer, each) {
  let seen = 0; const from = R.log.length;
  for (let i = 0; i < 400; i++) { R.set(R.now() + 50); R.H.tick(); while (seen < R.bodies.casts.length) { const c = R.bodies.casts[seen++], res = answer(c); if (res) R.H.exchange(c.key, res); } if (each) each(); for (let j = from; j < R.log.length; j++) if (R.log[j][0] === 'af:hunt:clash:end') return R.log[j][1]; }
  return null;
}

/* ---- the unseen contest: the schedule ---- */
{
  const R = duel(1), s = R.start, t0 = s.t;
  ok(s && s.id === R.tw && s.other === R.nc && s.d === 5 && s.display === 1500 && s.at.join() === [t0 + 1500, t0 + 5500, t0 + 9500].join() && s.endBy === t0 + 13500, 'the contest starts when the challenger arrives: 1.5 s of display, exchanges 0, 4 and 8 s after it');
  ok(R.H.all(5).length === 2 && R.H.roster().filter(a => a.state === 'clashing').length === 2 && R.H.actor(R.ov).state === 'patrol', 'two in the arena, both clashing; the third is elsewhere');
  const rs = R.H.reservations(); ok(rs.some(q => q.kind === 'lock' && q.d === 5) && rs.some(q => q.kind === 'exit' && q.d === 4 && q.by === s.clash) && s.exit === 4 && R.H.free(4) === false && R.H.free(5) === false, 'the district is locked and the loser\'s corridor (04) reserved before the first move');
  const cl = R.H.clash(); ok(cl && cl.id === s.clash && cl.a === R.tw && cl.b === R.nc && cl.phase === 'display' && cl.score.join() === '0,0' && typeof cl.safeLane === 'number', 'hunt.clash(): both ids, the score, the phase, the safe lane');
  inv(R, 'contest start');
  const end = R.until('af:hunt:clash:end', 20000, 50), casts = R.events('af:hunt:clash:cast'), exs = R.events('af:hunt:clash:exchange');
  ok(end && end.t === t0 + 13500 && end.t - (t0 + 1500) <= 12000, 'over 12 s after the display: at most 12 s of contest');
  const Lc = casts.filter(c => c.role === 'L'), Ac = casts.filter(c => c.role === 'A');
  ok(casts.length === 6 && Lc.map(c => c.t).join() === s.at.join() && Ac.map(c => c.t).join() === s.at.map(v => v + 2000).join(), 'the lead casts at 0, 4, 8 s; the answer 2 s after each');
  ok(Lc.every(c => c.heavy) && Ac.every(c => !c.heavy) && [0, 1, 2].every(e => casts.filter(c => c.ex === e && c.heavy).length === 1), 'one heavy pattern an exchange, never two at a time');
  ok(Lc[1].id !== Lc[0].id && [0, 1, 2].every(e => Lc[e].id !== Ac[e].id && Lc[e].other === Ac[e].id), 'the lead changes hands on the second exchange; lead and answer are the two rivals');
  const mv = c => D.bosses[R.H.actor(c.id).sp].moves[c.move];
  ok(casts.every(c => mv(c).id === c.moveId && mv(c).name === c.name && c.move < 5), 'every cast is one of that species\' own six moves (the sixth is locked: nobody is under 60% with a retreat spent... but Thornwake)');
  ok(Lc.every(c => mv(c).p >= 1.2) && Ac.every(c => mv(c).p < 1.2), 'heavy means power 1.2 or more; the answer is a lighter move');
  ok(exs.length === 6 && new Set(exs.map(e => e.key)).size === 6 && exs.every(e => casts.find(c => c.key === e.key).at === e.t), 'six casts, six resolutions, each once, at the moment the cast said');
  ok(casts.every(c => c.live === false), 'nobody watching: no cast was handed to a body');
  /* the score adds up, and the rival damage is capped */
  const sc = [0, 0]; for (const e of exs) { const side = e.id === R.tw ? 0 : 1; if (e.landed && e.heavy) sc[side] += 2; if (e.stagger) sc[side] += 1; ok(e.dmg <= 40 && e.dmg >= 0 && e.hp >= 1 && (e.landed || e.dmg === 0) && e.was - e.hp === e.dmg, `exchange ${e.key}: damage ${e.dmg} <= 4% of 1000`); }
  ok(sc.join() === end.score.join(), `a landed heavy 2, a stagger 1: ${end.score.join(' : ')}`);
  ok(end.loot === false && R.events('af:hunt:dead').length === 0 && R.H.state().paid.length === 0, 'no loot for dominance alone');
  const y = R.events('af:hunt:yield'); ok(y.length === 1 && y[0].id === end.loser && y[0].other === end.winner && y[0].to === 4 && y[0].from === 5 && y[0].gate === 'A' && y[0].loot === false, 'exactly one loser yields, down the reserved corridor: 05 A to 04');
  ok(R.H.clash() === null && R.H.all(5).length === 1 && R.H.at(5).id === end.winner && R.H.actor(end.loser).state === 'yielding' && R.H.actor(end.loser).to === 4, 'the winner holds the arena alone; the loser is on its way');
  inv(R, 'contest end');
  /* the same seed, twice: the same contest */
  const R2 = duel(1); R2.until('af:hunt:clash:end', 20000, 50); ok(JSON.stringify(R2.events('af:hunt:clash:exchange')) === JSON.stringify(exs), 'the same seed gives the same contest, blow for blow');
}

/* ---- scoring, the cap, the player's part (with bodies reporting) ---- */
{
  /* every cast lands for 9999: the cap */
  const R = duel(2, { live: true }), hp0 = [R.H.actor(R.tw).hp, R.H.actor(R.nc).hp];
  const end = play(R, () => ({ landed: true, dmg: 9999 })), exs = R.events('af:hunt:clash:exchange');
  ok(end && exs.length === 6 && exs.every(e => e.dmg === 40 && e.live), 'a body reporting 9999 a blow: 40 (4% of maximum HP) is what lands');
  ok(R.H.actor(R.tw).hp === hp0[0] - 120 && R.H.actor(R.nc).hp === hp0[1] - 120, 'three exchanges: at most 12% each');
  ok(end.score[0] + end.score[1] === 6 && end.how === 'score', 'three landed heavies: six points between them');
  ok(R.bodies.casts.length === 6 && R.events('af:hunt:clash:cast').every(c => c.live), 'all six casts were handed to the bodies');
  /* cannot kill, cannot go under 1 HP */
  const R2 = duel(3, { live: true }); R2.H.damage(R2.nc, 995); ok(R2.H.actor(R2.nc).hp === 5, '(Nacrecoil left on 5 HP by the player)');
  const e2 = play(R2, () => ({ landed: true, dmg: 9999 })); ok(e2 && R2.H.actor(R2.nc) && R2.H.actor(R2.nc).hp === 1 && R2.events('af:hunt:dead').length === 0, 'the rival cannot kill: it stops at 1 HP');
  const lowHits = R2.events('af:hunt:clash:exchange').filter(e => e.other === R2.nc); ok(lowHits[0].dmg === 4 && lowHits.slice(1).every(e => e.dmg === 0 && e.hp === 1), 'and blows after that do nothing more');
  /* the player's staggers count against the staggered boss; stagger from a light move is 1 */
  const R3 = duel(4, { live: true }); let did = false;
  const e3 = play(R3, c => (c.key.endsWith('A') ? { landed: true, dmg: 10, stagger: true } : { landed: false }), () => { if (!did && R3.H.clash() && R3.H.clash().phase === 'trade') { did = true; R3.H.stagger(R3.nc, { by: 'player' }); R3.H.stagger(R3.nc, { by: 'player' }); R3.H.stagger(R3.tw, { by: 'trap' }); } });
  const ans = R3.events('af:hunt:clash:exchange').filter(e => e.role === 'A'), twA = ans.filter(e => e.id === R3.tw).length, ncA = ans.filter(e => e.id === R3.nc).length;
  ok(e3.score.join() === [twA + 2, ncA].join() && R3.events('af:hunt:clash:score').length === 2 && R3.events('af:hunt:clash:score').every(s => s.id === R3.tw && s.other === R3.nc), `a stagger is 1 to whoever dealt it; the player's two on Nacrecoil go to Thornwake; a trap's counts for nobody (${e3.score.join(' : ')})`);
  inv(R3, 'scored');
}

/* ---- score, then the larger share of HP, then the earlier serial ---- */
{
  const none = () => ({ landed: false });
  const R = duel(5, { live: true }), e = play(R, none); ok(e.score.join() === '0,0' && e.how === 'hp' && e.winner === R.nc && e.loser === R.tw, 'level on points: Nacrecoil (100%) beats Thornwake (64%) on HP left');
  const R2 = duel(6, { live: true }); R2.H.damage(R2.nc, 360); const e2 = play(R2, none);
  ok(e2.score.join() === '0,0' && e2.how === 'serial' && e2.winner === R2.tw && R2.H.actor(R2.tw).serial < R2.H.actor(R2.nc).serial, 'level on points and on HP (64% each): the earlier spawn serial wins');
  const R3 = duel(7, { live: true }), e3 = play(R3, c => ({ landed: c.att === R3.tw && c.key.endsWith('L'), dmg: 1 })); ok(e3.how === 'score' && e3.winner === R3.tw && e3.score[0] > e3.score[1], 'points come before HP: Thornwake at 64% wins on a landed heavy');
  /* the yield pays the loser's pending retreat */
  ok(R2.H.actor(R2.nc).used.join() === '65' && R2.H.actor(R2.nc).queued.length === 0 && R2.events('af:hunt:threshold').filter(t => t.id === R2.nc).length === 1 && R2.events('af:hunt:threshold').find(t => t.id === R2.nc).how === 'yield', 'Nacrecoil crossed 65% during the contest: the yield is that retreat');
  ok(e2.crossed[1][0] === 1 && e2.crossed[0][0] === 0 && R2.events('af:hunt:flee').filter(f => f.id === R2.nc).length === 0, 'the crossing was tracked through the contest and caused no flight in it');
  R2.until('af:hunt:enter', 200000, 100, p => p.id === R2.nc); R2.H.damage(R2.nc, 1); R2.run(30000, 500); ok(R2.events('af:hunt:flee').filter(f => f.id === R2.nc).length === 0 && R2.H.actor(R2.nc).at === 4, 'found and hit again at 63.9%: it does not flee a second time for the same gate');
  inv(R2, 'yield as retreat');
}

/* ---- the loser's trail and where it goes; the winner exposed, then its own deferred retreat ---- */
{
  const R = duel(8, { live: true }); R.H.damage(R.tw, 345); ok(R.H.actor(R.tw).hp === 295 && R.H.actor(R.tw).queued.join() === '30' && R.H.actor(R.tw).state === 'clashing', 'Thornwake taken under 30% in the contest: queued, it fights on');
  const end = play(R, c => ({ landed: c.att === R.tw && c.key.endsWith('L'), dmg: 1 })), y = R.events('af:hunt:yield')[0];
  ok(end.winner === R.tw && end.exposedUntil === end.t + 2500 && y.id === R.nc, 'Thornwake wins and stands exposed for 2.5 s');
  const yt = R.H.trails.get(y.trail), ft = R.H.state().tr.find(t => t.a === R.tw);
  ok(yt && yt.k === 'yield' && yt.a === R.nc && yt.sp === 6 && yt.id !== (ft && ft.id) && yt.nodes.map(v => G.nodes[v].key).join('>') === 'AF05:M>AF05:N>AF05:A>AF04:F>AF04:L>AF04:N>AF04:M', 'the loser leaves a trail of its own kind (aqua scale fans), through 05 A to 04 F and up to M');
  ok(R.H.trails.list(R.now())[0].id === yt.id, 'drawn under the victor\'s ochre prints');
  R.run(2400, 100); ok(R.events('af:hunt:flee').filter(f => f.id === R.tw).length === 1, 'inside the 2.5 s: the winner does not leave'); R.H.damage(R.tw, 1);
  R.run(3000, 100); ok(R.events('af:hunt:flee').filter(f => f.id === R.tw).length === 1 && R.events('af:hunt:clear').length === 0, 'exposure over, but the loser is not through the gate yet: still there, and hittable');
  const clear = R.until('af:hunt:clear', 60000, 50); R.run(200, 50); const f2 = R.events('af:hunt:flee').filter(f => f.id === R.tw)[1];
  ok(clear && clear.id === R.nc && clear.gate === 'A' && f2 && f2.why === 'deferred' && f2.th.join() === '30' && f2.t >= clear.t && f2.t - clear.t < 100 && f2.t >= end.exposedUntil, 'the loser clears gate A: now the winner honours its own retreat (30%)');
  ok(f2.to !== 4 && R.H.actor(R.tw).used.join() === '65,30', 'not into the loser\'s corridor; both gates spent, once each');
  const e = R.until('af:hunt:enter', 200000, 100, p => p.id === R.nc); ok(e && e.to === 4 && e.state === 'hiding' && R.H.at(4).id === R.nc, 'the loser arrives in 04, the unoccupied district kept for it');
  inv(R, 'after the contest');
  /* and the 90 s: neither may be drawn into another contest */
  const R2 = duel(9), end2 = R2.until('af:hunt:clash:end', 20000, 50), st = R2.H.state(); ok(st.cool.length === 2 && st.cool.every(c => c[1] === end2.t + 90000), 'both are barred from another contest for 90 s');
  R2.until('af:hunt:enter', 200000, 100, p => p.id === end2.loser); const wn = end2.winner, ls = end2.loser;
  const lm = G.nodes[M(R2.H.actor(ls).at)]; R2.H.look({ d: R2.H.actor(ls).at, x: lm.x + 2, y: lm.y, fl: 0 }); R2.H.look(null);
  R2.H.force({ clash: true, roam: ls }); R2.run(200, 100); const rm = R2.events('af:hunt:roam').pop(); ok(R2.now() < end2.t + 90000 && rm && rm.id === ls && !rm.clash && rm.to !== 5, 'the loser, sent wandering with the clash branch forced inside the 90 s, does not go back for the winner');
  R2.H.force({ clash: null });
  void wn;
}

/* ---- kills come first ---- */
{
  const R = duel(10), t0 = R.start.t; R.run(6000, 100); const sc = R.H.clash().score.join();
  const k = R.H.damage(R.nc, 99999), end = R.events('af:hunt:clash:end')[0], dead = R.events('af:hunt:dead');
  ok(k.dead && end && end.how === 'kill' && end.dead === R.nc && end.winner === R.tw && end.loser === null && end.score.join() === sc && end.t < t0 + 13500, 'the player kills one mid-contest: the contest ends there, by the kill');
  ok(dead.length === 1 && dead[0].id === R.nc && dead[0].reward === true && dead[0].trophy === 'Tide pearl', 'the kill is paid as a kill (one reward), not as a contest');
  ok(R.H.clash() === null && R.events('af:hunt:yield').length === 0 && R.H.at(5).id === R.tw && R.H.actor(R.tw).state !== 'clashing' && R.H.free(4), 'nobody yields to a corpse; the survivor keeps the arena; the corridor is released');
  const before = R.log.length; R.run(60000, 250); ok(!R.log.slice(before).some(e => e[1].id === R.nc || e[1].other === R.nc) && R.H.actor(R.nc) === null, 'no order ever reaches the dead one again; it is not brought back to finish the scene');
  ok(R.events('af:hunt:clash:cast').every(c => c.t <= end.t) && R.events('af:hunt:clash:exchange').every(c => c.t <= end.t), 'its casts stop with it'); inv(R, 'kill in a contest');
  /* both */
  const R2 = duel(11); R2.run(3000, 100); R2.H.damage(R2.tw, 99999); R2.H.damage(R2.nc, 99999); const d2 = R2.events('af:hunt:dead');
  ok(d2.length === 2 && d2[0].reward && d2[1].reward && d2[0].rk !== d2[1].rk && R2.events('af:hunt:clash:end').length === 1 && R2.H.roster().length === 1 && R2.H.free(5) && R2.H.free(4), 'both killed: two kills, two rewards, one ended contest, every reservation gone'); inv(R2, 'both killed');
  R2.run(200000, 500); ok(R2.H.roster().length === 3 && new Set(R2.H.roster().map(a => a.id)).size === 3 && !R2.H.roster().some(a => a.id === R2.tw || a.id === R2.nc), 'two new actors take the two slots');
  /* the winner-to-be dies: the other does not yield, and its tracked crossing is honoured after the exposure */
  const R3 = duel(12, { live: true }); R3.H.damage(R3.nc, 400); R3.run(3000, 50); R3.H.damage(R3.tw, 99999);
  const f = R3.until('af:hunt:flee', 10000, 50, q => q.id === R3.nc), e3 = R3.events('af:hunt:clash:end')[0]; ok(f && f.why === 'deferred' && f.th.join() === '65' && f.t >= e3.t + 2500 && f.t < e3.t + 2700, 'the survivor had crossed a gate in the contest: 2.5 s later it takes that retreat'); inv(R3, 'survivor retreats');
}

/* ---- seen or unseen: one schedule, one resolution a cast ---- */
{
  /* a body that reports exactly what the unseen rule would have decided gives the same forest */
  const U = duel(20), Lv = duel(20, { live: true }); U.until('af:hunt:clash:end', 20000, 50);
  const want = {}; for (const e of U.events('af:hunt:clash:exchange')) want[e.key] = e;
  play(Lv, c => { const w = want[c.key]; return { landed: w.landed, stagger: w.stagger, dmg: w.dmg }; });
  const cu = U.events('af:hunt:clash:cast'), cl = Lv.events('af:hunt:clash:cast');
  ok(cu.length === 6 && cl.length === 6 && cu.every((c, i) => c.t === cl[i].t && c.key === cl[i].key && c.move === cl[i].move && c.id === cl[i].id && c.at === cl[i].at), 'seen and unseen run the same serialised schedule: the same casts, moves and moments');
  ok(JSON.stringify(U.events('af:hunt:clash:end')[0].score) === JSON.stringify(Lv.events('af:hunt:clash:end')[0].score) && U.H.actor(U.tw).hp === Lv.H.actor(Lv.tw).hp && U.H.actor(U.nc).hp === Lv.H.actor(Lv.nc).hp, 'and end with the same score and the same HP');
  /* a cast resolved by the schedule is closed: a body streaming in afterwards cannot land it again */
  const R = duel(21); R.until('af:hunt:clash:exchange', 20000, 10); const first = R.events('af:hunt:clash:exchange')[0], hp = R.H.actor(first.other).hp;
  ok(R.H.exchange(first.key, { landed: true, dmg: 40 }) === false && R.H.actor(first.other).hp === hp && R.events('af:hunt:clash:exchange').length === 1, 'the body streams in and reports the blow the schedule already resolved: refused');
  const pending = R.events('af:hunt:clash:cast').pop(); R.run(100, 10); if (R.events('af:hunt:clash:cast').length < 2) R.until('af:hunt:clash:cast', 5000, 10);
  const c2 = R.events('af:hunt:clash:cast').pop(); ok(c2.live === false && R.H.exchange(c2.key, { landed: true, dmg: 40 }) === false, 'a cast that began unseen stays the schedule\'s: a body that arrives mid-cast may show it but not resolve it'); void pending;
  const total = () => R.events('af:hunt:clash:exchange').reduce((s, e) => s + e.dmg, 0); R.until('af:hunt:clash:end', 20000, 50);
  ok(R.events('af:hunt:clash:exchange').length === 6 && 2000 - 360 - R.H.actor(R.tw).hp - R.H.actor(R.nc).hp === total(), 'six resolutions in all, and the HP lost is exactly their sum: nothing was applied twice');
  /* a cast handed to a body: its report lands once; a repeat is refused; the schedule does not add its own */
  const R2 = duel(22, { live: true }); let reps = 0, dup = 0;
  play(R2, c => { reps++; const a = R2.H.exchange(c.key, { landed: true, dmg: 30 }), b = R2.H.exchange(c.key, { landed: true, dmg: 30 }); if (a && !b) dup++; return null; });
  ok(reps === 6 && dup === 6 && R2.events('af:hunt:clash:exchange').length === 6 && R2.events('af:hunt:clash:exchange').every(e => e.dmg === 30 && e.live), 'a live report lands once, its repeat is refused, and the schedule adds nothing of its own');
  /* a body that takes the cast and vanishes (streamed out): the schedule resolves it, once, a little later */
  const R3 = duel(23, { live: true }); const late = [];
  play(R3, c => { late.push(c); return null; }); const ex3 = R3.events('af:hunt:clash:exchange'), ca3 = R3.events('af:hunt:clash:cast');
  ok(ex3.length === 6 && ex3.every(e => !e.live && e.t <= ca3.find(c => c.key === e.key).at + C.LIVE_GRACE), 'no report came: each cast is resolved by the schedule after 1.5 s of grace, by the end at the latest');
  ok(late.every(c => R3.H.exchange(c.key, { landed: true, dmg: 40 }) === false), 'and a report arriving after the contest is refused');
  ok(R3.H.exchange('AFC-9999:0L', { landed: true }) === false && R3.H.exchange('junk', {}) === false && R3.H.exchange(null, {}) === false, 'a key of another contest, or no key at all, is refused');
  ok(R3.H.damage(R3.tw, 50, { by: 'rival' }).applied === 0, 'rival damage without a cast key is never applied');
  /* the body is asked for the move; a good answer is used, a bad one is not */
  const R4 = duel(24, { live: true }); const asked = []; R4.bodies.pickMove = (id, q) => { asked.push({ id, q }); return q.heavy ? q.cands[q.cands.length - 1] : 99; };
  play(R4, () => ({ landed: false })); const c4 = R4.events('af:hunt:clash:cast');
  ok(asked.length === 6 && asked.every(a => Array.isArray(a.q.cands) && a.q.cands.length > 0 && a.q.rival), 'the body is asked which of its moves to use, twice an exchange');
  ok(c4.filter(c => c.heavy).every(c => { const a = asked.find(q => q.id === c.id && q.q.heavy); return a.q.cands.includes(c.move); }) && c4.every(c => c.move >= 0 && c.move <= 5 && (D.bosses[R4.H.actor(c.id) ? R4.H.actor(c.id).sp : 0].moves[c.move].p >= 1.2) === c.heavy), 'its choice is used when it is a legal one; a nonsense answer falls back to the dice');
  /* the sixth move: only under 60% with the first retreat spent */
  ok(asked.filter(a => a.id === R4.nc).every(a => !a.q.cands.includes(5)), 'Nacrecoil at 100% is never offered its sixth move');
  const R5 = duel(25, { live: true }); R5.H.damage(R5.tw, 100); const a5 = []; R5.bodies.pickMove = (id, q) => { a5.push({ id, q }); return 5; }; play(R5, () => ({ landed: false }));
  ok(a5.filter(a => a.id === R5.tw && a.q.heavy).every(a => a.q.cands.includes(5)) && R5.events('af:hunt:clash:cast').filter(c => c.id === R5.tw && c.heavy).every(c => c.move === 5 && c.moveId === 'thornwake6'), 'Thornwake at 54% with its first retreat spent may lead with Fault crown');
}

/* ---- a third arrival never enters ---- */
{
  const place = [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 6, calm: FAR }];
  /* sent at the arena while the contest is on */
  /* (how long Orivane takes from 06 M to its far gate J, so that it can be made to reach it 5 s into the contest) */
  const R0 = rig({ L, t0: 5000000 }); R0.ids = R0.H.force({ seed: 30, place }).ids; R0.H.force({ send: { id: R0.ids[2], to: 5 } }); const r0 = R0.H.state().act[2].r, toGate = HUNT.routeEvents(r0).find(e => e.k === 1 && HUNT.plan(r0).legs[e.i].pass).t * 1000;
  const R = rig({ L, t0: 5000000 }); R.ids = R.H.force({ seed: 30, place }).ids; R.tw = R.ids[0]; R.nc = R.ids[1]; R.ov = R.ids[2]; R.H.force({ clash: true, exit: 4 }); R.H.damage(R.tw, 360);
  const ra = R.H.state().act[0].r, startAt = ra.t0 + HUNT.plan(ra).dur * 1000; R.set(startAt + 5000 - toGate); R.H.tick();
  const sent = R.H.force({ send: { id: R.ov, to: 5 } }).sent; let inside = false; R.listeners.push(() => { if (R.H.all(5).some(a => a.id === R.ov)) inside = true; });
  const rp = R.until('af:hunt:repath', 200000, 50, p => p.id === R.ov); ok(R.H.clash() && R.H.clash().d === 5, '(the contest is on as the third reaches its gate)');
  ok(sent && rp && rp.why === 'contest' && rp.from === 5 && rp.to !== 5 && rp.to !== 4 && G.nodes[rp.at].key === 'AF06:J', 'the third contender reaches its far gate (06 J) while the contest is on: turned away to a free arena');
  const e = R.until('af:hunt:enter', 300000, 100, p => p.id === R.ov); ok(e && e.to === rp.to && !inside && R.H.at(rp.to).id === R.ov, 'and it settles there, never having stood in the contested arena'); inv(R, 'third contender');
  /* sent while the challenger is still on the road: the arena is promised, the third is turned away all the same */
  const R2 = rig({ L, t0: 5000000 }); R2.ids = R2.H.force({ seed: 31, place }).ids; const [tw, , ov] = R2.ids; R2.H.force({ clash: true }); R2.H.damage(tw, 360);
  R2.H.force({ send: { id: ov, to: 5 } }); const rp2 = R2.until('af:hunt:repath', 200000, 50, p => p.id === ov); ok(rp2 && (rp2.why === 'taken' || rp2.why === 'contest') && rp2.to !== 5, 'a third sent while the challenger is still on the road is turned away too');
  R2.run(300000, 250, () => { if (R2.H.all(5).length > 2) inside = true; const b = invariants(R2); if (b.length) ok(false, b[0]); }); ok(!inside, 'at no moment were three in one arena');
  /* during a contest nobody else can pick the locked arena or the loser's corridor */
  const R3 = duel(32, { place: [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 7, calm: FAR }], exit: 4 });
  R3.H.force({ clash: true, dest: { id: R3.ov, d: 4 } }); R3.H.damage(R3.ov, 360); const f = R3.events('af:hunt:flee').pop(); ok(f.id === R3.ov && f.to !== 4 && f.to !== 5 && !f.clash, `a third boss fleeing next door, pointed at the corridor with the clash branch forced, goes elsewhere (${f.to})`); inv(R3, 'corridor kept');
}

console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt dominance passed.');
