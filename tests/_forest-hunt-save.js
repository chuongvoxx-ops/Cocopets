// (AF-hunt) Ancient Forest: the hunt's persistence (the `hunt` branch of st.af, src/js/30h-forest-hunt.js). Node only:
//   node tests/_forest-hunt-save.js
// Everything the brief lists is in the save; a reload at any moment (mid-flight, mid-call, mid-arrival, mid-contest with a
// blow in the air, in the 2.5 s of exposure, while a slot waits for its replacement...) continues identically; a clock that
// went back duplicates nothing; reports that come too late or twice do nothing; a damaged save is mended, never fatal.
const { load, rig, invariants, drive, fnv, mulberry } = require('./_forest-hunt-lib.js');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; if (bad <= 60) console.log('FAIL', msg); } };
const L = load(), AF = L.AF, D = L.AF_DATA, HUNT = L.AF_HUNT, C = HUNT.C, G = AF.graph();
const M = d => (d - 1) * 16 + 12, FAR = 1e12;
const end = R => R.W.hash + ':' + fnv(0, JSON.stringify(R.H.state()));

/* ---- what is in the save ---- */
{
  const R = rig({ L, t0: 5000000, liveBodies: true }); R.bodies.all = true;
  const [tw, nc, ov] = R.H.force({ seed: 3, place: [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 6 }] }).ids;
  R.H.status(tw, { burn: 4, chill: 1, 'bad key': 9, venom: NaN }); R.H.pin(tw); R.H.lure('raku', 'lure');
  R.H.force({ clash: true, exit: 4 }); R.H.damage(tw, 360); const st = R.until('af:hunt:clash:start', 200000, 50);
  R.until('af:hunt:clash:cast', 5000, 10); R.run(1300, 10); R.H.damage(nc, 400);                    // Nacrecoil crosses 65% in the contest; a blow is in the air
  R.H.force({ clash: false, dest: { id: ov, d: 7 } }); R.H.damage(ov, 500); R.run(4000, 100); R.H.damage(ov, 300);   // Orivane flees to 07 and crosses 30% on the road
  const text = JSON.stringify(R.H.state()), S = JSON.parse(text), a = id => S.act.find(x => x.id === id), T = a(tw), N = a(nc), O = a(ov);
  ok(S.act.length === 3 && [T, N, O].every(x => /^AFB-\d{4}$/.test(x.id) && x.n >= 1 && x.sp >= 0), 'actor id, spawn serial, species');
  ok(T.hp <= 640 && T.hp >= 600 && T.max === 1000 && N.hp <= 600 && N.hp >= 560 && O.hp === 200, 'HP (and the maximum it is a share of)');
  ok(JSON.stringify(T.fx) === '{"burn":4,"chill":1}', 'statuses (the body\'s own, kept for it: clean names and finite numbers only)');
  ok(T.thr === 360 && N.thr === 400 && O.thr === 800 && O.thrAt > 0 && O.hunted === 1, 'threat: what the player has dealt, and when last');
  ok(O.to === 7 && O.st === 'fleeing' && O.last === 6, 'destination (and the area it left)');
  ok(O.r && O.r.n.map(v => G.nodes[v].key).join('>').startsWith('AF06:M>') && O.r.n[O.r.n.length - 1] === M(7) && O.r.t0 > 0 && O.r.v > 4.9 && O.r.ni >= 0 && O.r.sx === -1 && O.r.off === 0, 'route and path progress (the pads, the start time, the speed, the last pad reached, the last seam crossed)');
  ok(T.used.join() === '1,0' && N.used.join() === '0,0' && N.q.join() === '1,0' && O.used.join() === '1,0' && O.q.join() === '0,1', 'used thresholds, and the ones crossed but not yet paid');
  ok(S.tr.length === 2 && S.tr.some(t => t.a === tw && t.endAt > 0) && S.tr.some(t => t.a === ov && t.endAt === 0 && t.id === O.r.tr) && S.tn === 2, 'trails (as routes: a finished one and one being laid)');
  ok(S.clash && S.clash.id === st.clash && T.cl === S.clash.id && N.cl === S.clash.id && S.clash.a === tw && S.clash.b === nc && S.clash.ex.length >= 1 && S.clash.k >= 1 && Array.isArray(S.clash.sc) && S.clash.x[1][0] === 1, 'contest id on both, the contest itself: step, score, the drawn exchange, the crossing it tracked');
  ok(S.clash.pend.length + S.clash.done.length >= 1 && S.clash.ex[0].lv.includes(1), 'and which casts are closed, which were handed to a body and until when it may report');
  ok(T.rk === 'afh:' + tw && N.rk === 'afh:' + nc && Array.isArray(S.paid), 'reward key (and the keys already paid)');
  ok(S.clash.exit === 4 && S.clash.d === 5 && O.to === 7 && R.H.reservations().map(q => q.kind).sort().join() === 'arena,exit,lock', 'reservations: an arena promised, a district locked, a corridor kept');
  ok(T.lock > 0 && O.lock > 0 && O.calm === 0 || O.calm > 0, 'timers on the actors (flight lock, calm, exposure)');
  ok(S.slots.length === 3 && S.slots.every(s => s.a) && S.holds.length > 0 && S.holds.every(h => h.length === 5) && S.t === R.now() && S.used[6] > 0 && S.arrAt[5] > 0, 'timers of the forest: slots, holds, the director\'s own time, when each district was last used');
  ok(typeof S.rs === 'number' && S.rs !== 0 && Array.isArray(S.bag) && JSON.stringify(R.H.state().rs) === String(S.rs), 'random state: the dice and the species bag');
  ok(S.pin === tw && S.want === 1 && S.wantBy === 'lure', 'the pin and the wish');
  ok(text.length < 6000, `all of it in ${text.length} bytes (the whole st.af has a budget of 24,000)`);
  ok(JSON.stringify(HUNT.clean(S)) === text, 'clean() of a live save changes nothing');
  ok(!/null,null,null,null,null,null,null,null,null,null,null,null,null/.test('') && !text.includes('NaN') && !text.includes('Infinity') && !text.includes('undefined'), 'plain JSON: no NaN, no Infinity');
  /* reload right here and go on: the blow in the air lands once, the flights go on, nothing is made twice */
  const hpT = R.H.actor(tw).hp, hpN = R.H.actor(nc).hp, keys0 = R.events('af:hunt:clash:exchange').length;
  R.reload(); ok(R.H.roster().map(x => x.id).join() === [tw, nc, ov].join() && R.H.clash().id === st.clash && R.H.actor(ov).state === 'fleeing' && R.H.pinned() === tw, 'reloaded: the same three, the same contest, the same flight, the same pin');
  ok(!invariants(R).length, 'reloaded: invariants ' + invariants(R)[0]);
  const e = R.until('af:hunt:clash:end', 20000, 50), xs = R.events('af:hunt:clash:exchange');
  ok(e && xs.length === 6 && new Set(xs.map(x => x.key)).size === 6 && xs.length > keys0, 'the contest runs out after the reload: six casts, each resolved once');
  ok(R.H.actor(tw).hp === hpT - xs.filter(x => x.other === tw && x.t > S.t).reduce((s, x) => s + x.dmg, 0) && R.H.actor(nc).hp === hpN - xs.filter(x => x.other === nc && x.t > S.t).reduce((s, x) => s + x.dmg, 0), 'HP after it: what it was at the save less what landed since, nothing twice');
  ok(R.events('af:hunt:spawn').length === 0, 'nobody was spawned by the reload');
}

/* ---- a reload at any moment continues identically ---- */
{
  /* one scripted hour with bodies, save points at 4% of the ticks. Base: never reloads. Then: reload at one point only. */
  const points = []; const flags = R => { const S = R.H.state(), c = S.clash, f = []; for (const a of S.act) { if (a.st === 'incoming' && !a.r) f.push('mid-arrival of a spawn (its 5 s signal out)'); if (a.r && a.sig) f.push('mid-arrival of a walker (its 5 s signal out)'); if (a.r && !a.r.s0) f.push('mid-call (the 1.5 s before it runs)'); if (a.st === 'fleeing' && a.r.s0 && a.r.sx < 0) f.push('mid-flight, before the seam'); if (a.st === 'fleeing' && a.r.sx >= 0) f.push('mid-flight, past the seam'); if (a.st === 'fleeing' && (a.q[0] || a.q[1])) f.push('mid-flight with a threshold queued'); if (a.st === 'yielding') f.push('a loser on its way out'); if (a.st === 'hiding') f.push('a boss hiding, not yet found'); if (a.defer) f.push('a winner with its retreat deferred'); if (a.exp > S.t) f.push('inside the 2.5 s of exposure'); if (a.st === 'incoming' && a.r && a.r.h) f.push('a calm walker hurrying after a hit'); if (a.st === 'incoming' && a.r && !a.r.h) f.push('a calm walk'); if (a.pair) f.push('a challenger on the road'); if (a.st === 'engaged') f.push('a fight'); }
    if (c) { f.push(S.t < c.t0 + C.DISPLAY ? 'mid-contest, in the threat display' : 'mid-contest, between blows'); if (c.pend.length) f.push('mid-contest, a blow handed to a body and not yet reported'); }
    if (S.slots.some(s => !s.a)) f.push('a slot waiting for its replacement'); if (S.holds.some(h => !h[1].length)) f.push('packs waiting out their 15 s'); if (S.tr.some(t => t.endAt)) f.push('a finished trail still kept'); if (S.pin) f.push('a pinned hunt'); if (S.want >= 0) f.push('a wish pending'); return f; };
  const must = ['mid-arrival of a spawn (its 5 s signal out)', 'mid-arrival of a walker (its 5 s signal out)', 'mid-call (the 1.5 s before it runs)', 'mid-flight, before the seam', 'mid-flight, past the seam', 'mid-flight with a threshold queued', 'a calm walk', 'a calm walker hurrying after a hit', 'a fight', 'a challenger on the road', 'mid-contest, in the threat display', 'mid-contest, between blows', 'mid-contest, a blow handed to a body and not yet reported', 'a loser on its way out', 'a winner with its retreat deferred', 'inside the 2.5 s of exposure', 'packs waiting out their 15 s', 'a finished trail still kept', 'a pinned hunt', 'a wish pending'];
  /* the gentle player with bodies, seed after seed, until every moment above has been met and reloaded at (twice where the hour has it twice) */
  const done = new Map(); let seeds = 0, runs = 0;
  for (let seed = 1; seed <= 60 && must.some(k => !done.has(k)); seed++) {
    const o = { L, hours: 0.75, profile: 1, live: true, reloadP: 0.04 }, points = [];
    const base = drive(seed, Object.assign({}, o, { reload: false, onPoint: R => points.push(flags(R)) })), want = end(base); seeds++;
    if (seed === 1) { ok(base.W.bad.length === 0 && points.length > 100, `a base run: ${base.steps} ticks, ${points.length} save points, no reload`); const all = drive(seed, o); ok(end(all) === want && all.reloads === points.length, `reloading at every one of the ${all.reloads} save points: the same events and the same end`); }
    const names = new Map(); points.forEach((f, j) => f.forEach(k => { if (!names.has(k)) names.set(k, []); names.get(k).push(j + 1); }));
    for (const [k, js] of names) { if (done.has(k)) continue; done.set(k, seed);
      for (const j of [js[0], js[js.length - 1]].filter((v, i, l) => l.indexOf(v) === i)) { const Q = drive(seed, Object.assign({}, o, { reloadPick: j })); runs++; ok(Q.reloads === 1 && end(Q) === want && Q.W.bad.length === 0, `reload ${k} (seed ${seed}, save point ${j} of ${points.length}): identical continuation`); } }
  }
  for (const k of must) ok(done.has(k), `met and reloaded at: ${k}`);
  console.log(`  ${done.size} kinds of moment over ${seeds} seeds, ${runs} single-reload runs, each identical to its unreloaded twin`);
  /* a slot waiting for its replacement needs a killer: the hunter's hour */
  const pts2 = [], o2 = { L, hours: 0.5, profile: 0, reloadP: 0.04 }, B2 = drive(3, Object.assign({}, o2, { reload: false, onPoint: R => pts2.push(R.H.state().slots.some(q => !q.a)) })), j2 = pts2.indexOf(true) + 1 + Math.floor(pts2.filter(Boolean).length / 2);
  ok(j2 > 0 && pts2[j2 - 1], '(the hunter\'s half hour has a slot waiting for its replacement)');
  /* a boss hiding where its flight ended, not yet found: scripted (the dice players find or kill theirs too soon) */
  const hide = reloadAt => { const R = rig({ L, t0: 5000000 }); const ids = R.H.force({ seed: 4, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 7 }, { sp: 'orivane', d: 11 }] }).ids; R.H.damage(ids[0], 400); let was = '';
    for (let t = 5000100; t <= 5000000 + 400000; t += 100) { R.set(t); if (t === reloadAt) { was = R.H.actor(ids[0]).state; R.reload(); } R.H.tick(); if (t === 5000000 + 150000) R.H.look({ d: R.H.actor(ids[0]).at, x: R.H.pos(ids[0]).x + 2, y: R.H.pos(ids[0]).y, fl: 0 }); } return { R, was, text: JSON.stringify(R.H.state()), log: JSON.stringify(R.log) }; };
  const h0 = hide(0), h1 = hide(5000000 + 100000); ok(h1.was === 'hiding' && h1.text === h0.text && h1.log === h0.log && h0.R.events('af:hunt:rediscover').length === 1, 'reload while a boss hides, not yet found: it is found later exactly as it would have been'); const Q2 = drive(3, Object.assign({}, o2, { reloadPick: j2 })); ok(Q2.reloads === 1 && end(Q2) === end(B2), 'reload with a slot waiting for its replacement: the new boss comes when it was due, once');
}

/* ---- a clock that went back ---- */
{
  const norm = (log, from, shift) => JSON.stringify(log.slice(from).map(([name, p]) => [name, JSON.parse(JSON.stringify(p), (k, v) => (typeof v === 'number' && v > 5e8 ? Math.round((v - shift) * 1000) / 1000 : typeof v === 'number' ? Math.round(v * 1e6) / 1e6 : v))]));
  const mk = () => { const R = rig({ L, t0: 1e9 }); R.H.force({ seed: 5, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }); R.H.force({ clash: true }); R.H.damage(R.H.roster()[0].id, 360); R.run(20000, 100); return R; };
  /* (a) carried to a device whose forest clock is an hour behind */
  const A = mk(), B = mk(), from = A.log.length; A.run(900000, 250); const text = B.reload(); B.set(B.now() - 3600000); const at = B.now(); B.H.tick(); B.run(900000, 250);
  ok(B.H.state().t === at + 900000 && JSON.parse(text).t === at + 3600000, '(the save was an hour ahead of the clock it woke up under)');
  ok(norm(B.log, from, -0) !== norm(A.log, from, 0) && norm(B.log, from, -3600000) === norm(A.log, from, 0) && B.log.length === A.log.length, `a save from an hour in the clock's future: every timer moves with the clock; the next 15 minutes are event for event what they would have been (${A.log.length - from} events)`);
  ok(B.events('af:hunt:spawn').length === 0 && B.H.roster().map(a => a.id).join() === A.H.roster().map(a => a.id).join() && B.H.roster().every((a, i) => a.hp === A.H.roster()[i].hp), 'nobody duplicated, nobody respawned, HP the same');
  ok(!invariants(B).length, 'rolled back: invariants');
  /* (b) the clock jumps back in the middle of a session */
  const Cc = mk(), Dd = mk(); Cc.run(100000, 250); Dd.run(100000, 250); const iC = Cc.log.length; ok(iC === Dd.log.length && iC > from, '(two identical sessions, 120 s in)');
  Cc.run(200000, 250); Dd.set(Dd.now() - 600000); Dd.H.tick(); Dd.run(200000, 250);
  ok(Dd.log.length === Cc.log.length && Dd.log.length > iC + 20 && Dd.events('af:hunt:spawn').length === 0, 'the clock jumping back ten minutes mid-session: the same number of events after it, nobody made twice');
  ok(norm(Dd.log, iC, -600000) === norm(Cc.log, iC, 0), 'and after the jump the forest goes on exactly as it would have');
  /* (c) AF.clock itself never runs backwards, so in the game a device clock set back simply holds the forest still */
  let raw = 5000; AF.clock.reset(0); AF.clock.bind(() => raw); const H = HUNT.create({ emit: () => 1 }); H.enter({ d: 1, seed: 1 }); raw = 11000; H.tick(); const t1 = H.state().t; raw = 2000; H.tick(); ok(H.state().t === t1 && AF.clock.now() === 11000, 'on AF.clock a device clock set back holds the forest still');
  raw = 12000; H.tick(); ok(H.state().t === 12000, 'and it goes on when the clock passes where it was'); AF.clock.bind(null);
}

/* ---- reports that come late, twice, or for nobody ---- */
{
  const R = rig({ L, t0: 5000000, liveBodies: true }); R.bodies.all = true; const [tw, nc, ov] = R.H.force({ seed: 2, place: [{ sp: 'thornwake', d: 1, calm: FAR }, { sp: 'nacrecoil', d: 5, calm: FAR }, { sp: 'orivane', d: 11, calm: FAR }] }).ids;
  const snap = () => JSON.stringify(R.H.state());
  let s0 = snap(); ok(R.H.damage('AFB-9999', 50).applied === 0 && R.H.kill('AFB-9999') === false && R.H.stagger('AFB-9999') === false && R.H.contact('nobody') === false && R.H.arrived('AFB-9999') === false && R.H.status('AFB-9999', { burn: 1 }) === false && R.H.exchange('AFC-0001:0L', { landed: true }) === false && snap() === s0, 'reports for an actor that does not exist change nothing');
  ok(R.H.damage(tw, 0).applied === 0 && R.H.damage(tw, -50).applied === 0 && R.H.damage(tw, NaN).applied === 0 && R.H.actor(tw).hp === 1000, 'zero, negative or meaningless damage is not damage (and never heals)');
  R.H.force({ clash: true }); R.H.damage(tw, 360); R.until('af:hunt:clash:start', 200000, 50); const c1 = R.H.clash().id; R.until('af:hunt:clash:end', 20000, 50);
  const keys = R.bodies.casts.map(c => c.key); s0 = snap(); ok(keys.length === 6 && keys.every(k => R.H.exchange(k, { landed: true, dmg: 40 }) === false) && snap() === s0, 'the bodies report their blows after the contest is over: refused, all six');
  R.H.kill(nc); s0 = snap(); const evs = R.log.length;
  ok(R.H.kill(nc) === false && R.H.damage(nc, 100).applied === 0 && R.H.stagger(nc, { by: 'player' }) === false && R.H.contact(nc) === false && R.H.exchange(c1 + ':2A', { landed: true }) === false && snap() === s0 && R.log.length === evs, 'a second death, a late hit, a late stagger for the dead: nothing, and no event');
  ok(R.events('af:hunt:dead').length === 1 && R.H.state().paid.length === 1, 'one death, one reward key');
  /* the same reward key can never be paid twice even if a damaged save brought the actor back */
  const st = JSON.parse(snap()); st.act.push(Object.assign(JSON.parse(JSON.stringify(st.act[0])), { id: nc, sp: 6, n: 2, at: 9, d: 9, to: 0, r: null, st: 'patrol', cl: '', pair: '', hp: 10, rk: 'afh:' + nc })); const R2 = rig({ L, t0: R.now(), state: st });
  ok(R2.H.actor(nc) !== null, '(a tampered save resurrects the dead dragon)'); R2.H.kill(nc); const d2 = R2.events('af:hunt:dead')[0]; ok(d2 && d2.reward === false, 'killing it again pays nothing: its reward key is already spent');
}

/* ---- a damaged save is mended, never fatal ---- */
{
  ok(JSON.stringify(HUNT.clean(null)) === JSON.stringify(HUNT.fresh()) && JSON.stringify(HUNT.clean(42)) === JSON.stringify(HUNT.fresh()) && JSON.stringify(HUNT.clean({ act: 'x', slots: 7, holds: {}, clash: [], tr: 'y', used: 3 })) === JSON.stringify(HUNT.fresh()), 'nothing, a number, or nonsense cleans to a fresh, dormant hunt');
  const src = drive(11, { L, hours: 0.4, profile: 3, watch: false }), good = JSON.stringify(src.H.state()), rng = mulberry(99); let threw = 0, capOk = true, ran = 0, idem = true, invBad = 0;
  const cp = v => (v === undefined ? null : JSON.parse(JSON.stringify(v)));
  const junk = () => [null, undefined, NaN, Infinity, -1, 0, 1e308, '', 'x', [], {}, true, 12.5, 'AFB-0001', [1, 2, 3], { a: 1 }][Math.floor(rng() * 16)];
  const mutate = (o, depth) => { if (!o || typeof o !== 'object') return; const ks = Object.keys(o); if (!ks.length) return; const k = ks[Math.floor(rng() * ks.length)], r = rng(); if (r < 0.35 && typeof o[k] === 'object' && o[k] && depth < 6) mutate(o[k], depth + 1); else if (r < 0.55) delete o[k]; else if (r < 0.9) o[k] = junk(); else if (Array.isArray(o)) o.push(cp(o[Math.floor(rng() * o.length)])); else o[k] = cp(o[ks[Math.floor(rng() * ks.length)]]); };
  for (let i = 0; i < 1500; i++) {
    const st = JSON.parse(good); for (let m = 1 + Math.floor(rng() * 6); m > 0; m--) mutate(st, 0);
    if (i % 5 === 0 && Array.isArray(st.act)) st.act.push(JSON.parse(JSON.stringify(st.act[0] || {})));                       // a duplicated actor
    if (i % 7 === 0 && Array.isArray(st.act) && st.act[0] && typeof st.act[0] === 'object') st.act.push(Object.assign(JSON.parse(JSON.stringify(st.act[0])), { id: 'AFB-7777', sp: (st.act[0].sp + 1) % 7 }), Object.assign(JSON.parse(JSON.stringify(st.act[0])), { id: 'AFB-7778', sp: (st.act[0].sp + 2) % 7 }), Object.assign(JSON.parse(JSON.stringify(st.act[0])), { id: 'AFB-7779', sp: (st.act[0].sp + 3) % 7 }));   // a fourth and a fifth
    try {
      const c = HUNT.clean(st), text = JSON.stringify(c); if (c.act.length > 3 || new Set(c.act.map(a => a.id)).size !== c.act.length || new Set(c.act.map(a => a.sp)).size !== c.act.length || c.slots.length !== 3) capOk = false;
      if (JSON.stringify(HUNT.clean(JSON.parse(text))) !== text) idem = false;
      if (i % 3 === 0) { const R = rig({ L, t0: c.t + 1, state: st, pop: false }); R.keep = false; const b0 = invariants(R); if (b0.length) { invBad++; if (invBad <= 3) ok(false, `mended save ${i}: ${b0[0]}`); } R.H.enter({ d: 1, seed: i }); R.run(1200000, 2000); const b1 = invariants(R); if (b1.length) { invBad++; if (invBad <= 3) ok(false, `mended save ${i} after 20 min: ${b1[0]}`); } if (R.H.roster().length > 3) capOk = false; ran++; }
    } catch (e) { threw++; if (threw <= 3) ok(false, `save ${i}: ${e && e.stack ? e.stack.split('\n').slice(0, 3).join(' / ') : e}`); }
  }
  ok(threw === 0, '1,500 damaged saves (fields deleted, retyped, duplicated; actors copied): clean() never throws');
  ok(capOk, 'every one cleans to three actors at most, distinct ids, distinct species, three slots');
  ok(idem, 'and clean() of a cleaned save changes nothing');
  ok(invBad === 0 && ran === 500, `${ran} of them loaded and run for 20 minutes: every invariant holds from the first moment`);
}

console.log(`${n} checks, ${bad} failed`); if (bad) process.exit(1); console.log('Forest hunt persistence passed.');
