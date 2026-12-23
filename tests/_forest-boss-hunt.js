// (AF-boss) Ancient Forest: the bodies and the REAL hunt director together, in node. usage: node tests/_forest-boss-hunt.js
// The module `bosses` (30g) runs on a stand-in engine (tests/_forest-boss-lib.js) beside the director (30h) on a clock the test owns.
//   A. the body: made on the lesser-boss path at clamp(L + 2), mirrors the director's HP, aggro and contact, two bodies at most
//   B. the brief's reproducible hunt through the adapter: Thornwake at 01 hurt to 64% staggers, calls for 1.5 s, runs M -> D ->
//      Lily Beck -> 05 H -> M (hittable all the way, nothing healed, no cast left behind), clashes with Nacrecoil (1.5 s of threat,
//      real moves on the director's schedule, every cast resolved once, rival damage capped, the safe lane safe), the player
//      tips the score, the loser leaves by 05 A for 04 F, the winner stands exposed 2.5 s; then a kill in the middle of a route
//   C. the same contest unseen: the same schedule from the same save
//   D. flight at 65% and at 30%, once each; one huge hit spends both on one flight; a lethal hit first
//   E. unload and reload in the middle of a fight: HP, spent gates and the level it was first struck at are kept
const { load, stage } = require('./_forest-boss-lib');
let fails = 0, n = 0; const ok = (c, s) => { n++; if (!c) { fails++; console.log('FAIL ' + s); } else if (process.env.V) console.log('ok   ' + s); return !!c; };
const L = load(true), PLACE = [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }];
const hyp = Math.hypot, angd = L.AF_BOSS.angd;
const mirror = T => { for (const b of T.B.bodies()) { const A = T.H.actor(b.id); if (A && Math.abs(b.m.hp - A.hp) > 1e-6) return false; } return true; };

/* ---------- A + B ---------- */
let saveAtClash = null, liveSchedule = null;
{ const T = stage({ L, level: 10 }), H = T.H, B = T.B, me = T.me;
  const ids = H.force({ seed: 11, place: PLACE }).ids, tw = ids[0], nc = ids[1], ov = ids[2];
  ok(ids.every(Boolean) && H.roster().length === 3, 'Thornwake at 01, Nacrecoil at 05, Orivane at 11: three actors');
  T.near(tw, 6); T.step(1.2);
  const m = B.body(tw), st = B.stats(12);
  ok(m && m.lesser && m.af && m.af.kind === 'boss' && m.af.actor === tw && T.mons.includes(m), 'near the pet Thornwake has a body, made on the lesser-boss path');
  ok(B.level() === 12 && m.maxhp === st.hp && m.hp === H.actor(tw).hp && m.dmg === st.dmg, `level clamp(10 + 2) = 12: health ${m.maxhp}, one reference hit ${st.dmg.toFixed(1)}; the body shows the director's HP`);
  ok(B.bodies().length === 1 && !B.body(nc) && !B.body(ov), 'the two far away are actors only');
  T.step(4);
  ok(H.actor(tw).state === 'engaged' && m.aggro, 'in sight inside 18 m it takes the pet on, and the director hears the contact (engaged)');
  const casts0 = T.ev('af:boss:cast').filter(e => e.id === tw);
  ok(casts0.length >= 1 && casts0[0].move === 0, 'it opens with Furrow (af:boss:cast)');
  T.step(6, () => T.near(tw, 3)); ok(T.hurts.length > 0 && T.hurts.every(h => h.by === tw), `its moves strike through the game's hurtPet (${T.hurts.length} blows on a pet that stands in them)`);
  const per = {}; for (const h of T.hurts) per[h.t.toFixed(3)] = (per[h.t.toFixed(3)] || 0) + 1; ok(Object.values(per).every(v => v <= 2), 'never a blow every frame');
  /* a player's blows */
  T.X.hitMon(m, 100, {}); T.step(0.05); ok(mirror(T) && H.actor(tw).hp === st.hp - 100 && T.ev('af:boss:hit').some(e => e.id === tw && Math.abs(e.dmg - 100) < 1e-6), 'a blow is reported once (af:boss:hit) and mirrored');
  ok(H.actor(tw).fx.lv === 12, 'from the first blow the level rides in the actor (fx.lv = 12)');
  /* the flight at 64%, the occupied neighbour forced (the brief's script) */
  H.force({ clash: true, exit: 4 });
  T.near(tw, 4); T.step(0.2); B.cast(tw, 5, me); T.step(0.4); ok(B.busy(tw), 'a move is winding up as the blow lands');
  const hurts0 = T.hurts.length, casts1 = T.ev('af:boss:cast').length;
  T.X.hitMon(m, m.hp - Math.floor(0.64 * st.hp), {}); T.step(0.05);
  const fl = T.ev('af:hunt:flee').find(e => e.id === tw), A1 = H.actor(tw);
  ok(fl && fl.th.join() === '65' && A1.state === 'fleeing' && Math.abs(A1.hp / A1.hpMax - 0.64) < 0.001, 'at 64% it flees: the 65% gate is spent, HP is what the player left it');
  const rt = A1.route || [], iD = rt.indexOf('AF01:D'); ok(fl && fl.gate === 'D' && rt[0] === 'AF01:M' && iD > 0 && rt[iD + 1] === 'AF05:H' && rt[iD + 2] === 'AF05:M' && rt.length === iD + 3, 'its road: 01 M -> D -> Lily Beck -> 05 H -> M (' + rt.join(' ') + ')');
  ok(!B.busy(tw) && B.info(tw).R.c === null, 'the move it was winding up is gone at once (stale hazards retired)');
  const x0 = m.x, y0 = m.y, gate = T.AF.pad(1, 'D'); T.step(0.3); ok(B.info(tw).pose.k === 'stagger' && m.x === x0 && m.y === y0, 'it visibly staggers where it stands');
  T.step(1.0); ok(B.info(tw).pose.k === 'call' && Math.abs(angd(Math.atan2(gate.y - m.y, gate.x - m.x), m.a)) < 0.2 && hyp(m.x - x0, m.y - y0) < 0.01, 'then faces its chosen gate (D) and gives the retreat call, still on the spot');
  T.step(0.6); const moved = hyp(m.x - x0, m.y - y0); ok(moved > 0.3 && B.info(tw).pose.k === 'run', `after 1.5 s it runs (${moved.toFixed(1)} tiles in the first moments)`);
  /* hittable on the road, nothing healed, the body where the director says */
  let off = 0, healed = false, hp = H.actor(tw).hp, lastX = m.x, lastY = m.y, jump = 0, crossed = false;
  T.step(8, (TT, dt) => { T.near(tw, 5); const p = H.pos(tw), d = hyp(p.x - m.x, p.y - m.y); if (TT.g.t % 1 < dt && d > off) off = d; const a = H.actor(tw); if (a.hp > hp) healed = true; hp = a.hp; jump = Math.max(jump, hyp(m.x - lastX, m.y - lastY) / dt); lastX = m.x; lastY = m.y; });
  T.X.hitMon(m, 50, {}); T.step(0.05);
  ok(H.actor(tw).hp === hp - 50 && !healed && mirror(T), 'on the road it is struck like anything else: 50 off, nothing healed');
  ok(off < 0.8 && jump < 4.3 * 1.15 * 2.2, `the body keeps to hunt.pos (at most ${off.toFixed(2)} tiles off once under way; fastest step ${jump.toFixed(1)} tiles/s: no teleport)`);
  ok(T.ev('af:boss:cast').length === casts1 && T.hurts.length === hurts0, 'no move is cast and no blow lands on the pet from the moment it turns to flee');
  ok(H.pursuit() && H.pursuit().id === tw, 'the director holds it as an active pursuit');
  /* into 05: the pet keeps up; Nacrecoil gets its body; two bodies, never three */
  let guard = 0; while (!T.ev('af:hunt:clash:start').length && guard++ < 400) T.step(0.25, () => T.near(tw, 5));
  const cs = T.ev('af:hunt:clash:start')[0]; ok(!!cs && cs.d === 5 && cs.id === tw && cs.other === nc, 'it reaches 05 M and the contest starts with Nacrecoil');
  crossed = T.ev('af:hunt:cross').some(e => e.id === tw && e.from === 1 && e.to === 5); ok(crossed, 'the seam 01 -> 05 was crossed once');
  saveAtClash = T.save();
  const M5 = T.AF.pad(5, 'M'), lane = B.safeLane();
  ok(lane && Math.abs(lane.w - 2) < 1e-9, 'a safe lane is laid: 4 m wide, from the arena outwards, away from the loser\'s way out');
  me.x = lane.x + Math.cos(lane.a) * 6; me.y = lane.y + Math.sin(lane.a) * 6; T.step(0.6);
  const mn = B.body(nc); ok(mn && B.bodies().length === 2 && B.spawn({ id: ov, sp: 4 }, { x: M5.x, y: M5.y }) === null, 'both have bodies; a third body is refused');
  T.step(0.6); const bt = B.info(tw), bn = B.info(nc);
  ok(bt.pose.k === 'threat' && bn.pose.k === 'threat' && Math.abs(angd(Math.atan2(mn.y - m.y, mn.x - m.x), m.a)) < 0.5 && Math.abs(angd(Math.atan2(m.y - mn.y, m.x - mn.x), mn.a)) < 0.5, 'the 1.5 s threat display: face to face');
  const hurtsC = T.hurts.length, tC0 = T.now(); let tipped = false, mir = true, exposedSeen = 0, wn = null, endT = 0, castsInExpose = 0;
  guard = 0; while (!T.ev('af:hunt:clash:end').length && guard++ < 200) { T.step(0.1); if (!mirror(T)) mir = false;
    if (!tipped && T.now() - tC0 > 3000) { tipped = B.stagger(nc, 0.6, { by: 'player' }); T.X.hitMon(mn, 20, {}); } }
  const ce = T.ev('af:hunt:clash:end')[0], kc = T.ev('af:hunt:clash:cast'), xs = T.ev('af:hunt:clash:exchange');
  ok(!!ce && T.now() - tC0 <= 1500 + 12000 + 200, `the contest ends inside 1.5 s + 12 s (${((T.now() - tC0) / 1000).toFixed(1)} s)`);
  ok(kc.length >= 4 && kc.every(e => e.live), `the director hands its casts to the bodies (${kc.length}, all live)`);
  const keys = xs.map(e => e.key); ok(xs.length === kc.length && new Set(keys).size === keys.length, `every cast is resolved exactly once (${xs.length} exchanges)`);
  const liveN = xs.filter(e => e.live).length; ok(liveN === xs.length, `each outcome is the body's own report (${liveN} of ${xs.length})`);
  const bodyCasts = T.ev('af:boss:cast').filter(e => e.key); ok(bodyCasts.length >= 1 && bodyCasts.every(e => keys.includes(e.key) && kc.find(k => k.key === e.key).move === e.move), `the bodies cast the director's own moves (${bodyCasts.map(e => e.name).join(', ')})`);
  ok(xs.every(e => e.dmg <= 0.04 * H.C.RIVAL_CAP / 0.04 * (e.other === tw ? H.actor(tw).hpMax : (H.actor(nc) || { hpMax: st.hp }).hpMax) + 1e-6 && e.hp >= 1), 'rival damage is capped at 4% of the victim\'s health an exchange and never kills');
  ok(xs.some(e => e.landed) && mir, `blows land between them (${xs.filter(e => e.landed).length} landed) and both bars follow the director throughout`);
  ok(tipped && T.ev('af:hunt:clash:score').some(e => e.other === nc && e.by === 'player'), 'the player\'s stagger on Nacrecoil counts against it');
  ok(T.hurts.length === hurtsC, 'the pet stood in the safe lane through the whole contest and was never struck');
  liveSchedule = kc.map(e => [e.key, e.at - tC0].join('@'));
  ok(ce.loser === nc && ce.winner === tw, `Nacrecoil loses (${ce.how}: ${ce.score.join(' : ')})`);
  const yl = T.ev('af:hunt:yield')[0], An = H.actor(nc); ok(yl && yl.id === nc && yl.to === 4 && An.route.includes('AF05:A') && An.route.includes('AF04:F') && An.state === 'yielding', 'the loser leaves by 05 A for 04 F (' + (An.route || []).join(' ') + ')');
  ok(B.safeLane() === null, 'the lane is taken up when the contest ends');
  /* the winner: exposed 2.5 s, no cast */
  endT = T.g.t; const c0 = T.ev('af:boss:cast').length; me.x = m.x + 3; me.y = m.y; T.step(2.3, () => { if (bt.pose.k === 'exposed') exposedSeen++; });
  castsInExpose = T.ev('af:boss:cast').filter(e => e.id === tw).length - T.ev('af:boss:cast').slice(0, c0).filter(e => e.id === tw).length;
  ok(exposedSeen > 100 && castsInExpose === 0, 'the winner stands exposed for 2.5 s: no move, though the pet is beside it'); void endT; void wn;
  T.step(3.5, () => { me.x = m.x + 3; me.y = m.y; }); ok(T.ev('af:boss:cast').filter(e => e.id === tw).length > T.ev('af:boss:cast').slice(0, c0).filter(e => e.id === tw).length, 'then it fights on');
  /* the loser killed in the middle of its road */
  guard = 0; while (H.actor(nc) && !H.actor(nc).route && guard++ < 50) T.step(0.1);
  T.step(3, () => T.near(nc, 4)); const my = B.body(nc) || mn, pn = H.pos(nc), deadBefore = T.ev('af:hunt:dead').length;
  ok(H.actor(nc).state === 'yielding' && hyp(my.x - pn.x, my.y - pn.y) < 1, 'the pet follows the yielding dragon down its road');
  T.X.hitMon(my, 1e9, {}); T.step(0.3);
  const dd = T.ev('af:hunt:dead').filter(e => e.id === nc), bd = T.ev('af:boss:dead').filter(e => e.id === nc);
  ok(dd.length === 1 && dd[0].reward === true && dd[0].trophy === 'Tide pearl' && T.ev('af:hunt:dead').length === deadBefore + 1, 'a fatal blow on the road: one defeat, one reward (the Tide pearl), there');
  ok(bd.length === 1 && bd[0].trophy === 'Tide pearl' && /Aqua scale/.test(bd[0].trail) && !H.actor(nc) && !B.body(nc) && !T.mons.includes(my), 'the body is gone with its actor; af:boss:dead carries the trophy and the trail kind');
  const slot = H.slots().find(s => !s.id); ok(slot && slot.due - T.now() >= 119000 && slot.due - T.now() <= 180000, 'its slot is refilled after 120-180 s by somebody new');
  const evN = T.events.length; T.step(2); ok(!T.events.slice(evN).some(e => e[1].id === nc), 'no order survives the dead actor');
  T.close(); ok(T.mons.filter(x => x.af).length === 0 && T.AF.listeners() === 0, 'leaving the forest takes every body and listener with it');
}

/* ---------- C. the same contest, unseen ---------- */
{ const T = stage({ L, level: 10, save: saveAtClash, enter: false, t0: 0 }); T.H.enter({ d: 1 }); const c = T.H.clash();
  ok(!!c && T.B.bodies().length === 0, 'the save taken as the contest began, reloaded with the player elsewhere: a contest, no bodies');
  const t0 = c.t0; T.me.x = 5; T.me.y = 5; let guard = 0; while (T.H.clash() && guard++ < 400) T.away(100);
  const kc = T.ev('af:hunt:clash:cast'), xs = T.ev('af:hunt:clash:exchange'), sched = kc.map(e => [e.key, e.at - t0].join('@'));
  ok(kc.length >= 4 && kc.every(e => !e.live) && xs.length === kc.length && xs.every(e => !e.live), `unseen, the director resolves the same schedule itself, once (${xs.length} exchanges)`);
  ok(liveSchedule && sched.map(s => s.split('@')[0]).join() === liveSchedule.map(s => s.split('@')[0]).join(), 'the same casts in the same order as the contest that was watched: ' + sched.map(s => s.split('@')[0].replace(/^AFC-\d+:/, '')).join(' '));
  ok(T.ev('af:hunt:clash:end').length === 1 && T.ev('af:hunt:yield').length === 1, 'and ends with exactly one loser yielding'); T.close(); }

/* ---------- C2. the same save with the player arriving while the contest is under way ---------- */
{ const T = stage({ L, level: 10, save: saveAtClash, enter: false, t0: 0 }); T.H.enter({ d: 1 }); const M5 = T.AF.pad(5, 'M'); T.me.x = 5; T.me.y = 5; T.step(2.5);
  ok(T.B.bodies().length === 0 && !!T.H.clash(), 'the contest begins unseen');
  T.me.x = M5.x + 8; T.me.y = M5.y + 8; T.step(1.2); const bs = T.B.bodies();
  ok(bs.length === 2 && bs.every(b => b.clash) && !!T.B.safeLane(), 'the player walks in on it: both bodies are made into the contest (stations, the lane), not into a fight with the pet');
  let guard = 0; while (T.H.clash() && guard++ < 300) T.step(0.1);
  const xs = T.ev('af:hunt:clash:exchange'), keys = xs.map(e => e.key);
  ok(xs.length >= 4 && new Set(keys).size === keys.length && xs.some(e => e.live) && xs.some(e => !e.live), `casts before the arrival were the director's, later ones the bodies'; each resolved once (${xs.map(e => (e.live ? 'body' : 'dice')).join(' ')})`);
  ok(T.ev('af:boss:cast').every(e => e.key), 'neither turned on the pet while it had a rival'); T.close(); }

/* ---------- D. the two gates ---------- */
{ const T = stage({ L, level: 10 }), H = T.H, B = T.B; const tw = H.force({ seed: 5, place: PLACE }).ids[0]; H.force({ clash: false });
  T.near(tw, 6); T.step(1.2); let m = B.body(tw); const max = m.maxhp;
  T.X.hitMon(m, m.hp - Math.floor(0.64 * max), {}); T.step(0.1); ok(T.ev('af:hunt:flee').length === 1 && T.ev('af:hunt:flee')[0].th.join() === '65', 'the 65% gate: one flight');
  /* the second gate crossed on the road, inside the 20 s lock: queued, and honoured once it has been engaged again */
  T.step(3, () => T.near(tw, 5)); T.X.hitMon(m, m.hp - Math.floor(0.29 * max), {}); T.step(0.1);
  ok(T.ev('af:hunt:flee').length === 1 && H.actor(tw).queued.join() === '30' && H.actor(tw).state === 'fleeing', 'the 30% gate crossed inside the 20 s lock is queued, not run');
  let guard = 0; while (H.actor(tw).route && guard++ < 600) T.step(0.25, () => T.near(tw, 5));
  ok(H.actor(tw).state === 'hiding' || H.actor(tw).state === 'patrol' || H.actor(tw).state === 'engaged', 'it reaches another arena (' + H.actor(tw).d + ') and goes to ground');
  ok(T.ev('af:hunt:flee').length === 1, 'the queued gate waits until it is found and engaged again');
  T.step(1, () => T.near(tw, 4)); m = B.body(tw); ok(m && Math.abs(m.hp / max - 0.29) < 0.001, 'found again there, with the damage it left with');
  guard = 0; while (T.ev('af:hunt:flee').length < 2 && guard++ < 200) T.step(0.25, () => T.near(tw, 4));
  ok(T.ev('af:hunt:flee').length === 2 && T.ev('af:hunt:flee')[1].th.join() === '30', 'and honoured once it has re-engaged and the lock is over: the second flight');
  guard = 0; while (H.actor(tw).route && guard++ < 600) T.step(0.25, () => T.near(tw, 5));
  T.step(3, () => T.near(tw, 4)); m = B.body(tw); T.X.hitMon(m, m.hp - Math.floor(0.05 * max), {}); T.step(25, () => T.near(tw, 4));
  ok(T.ev('af:hunt:flee').length === 2 && T.ev('af:hunt:threshold').length === 2, 'no third flight: each gate once');
  ok(B.info(tw).R.casts > 0 && T.ev('af:boss:cast').some(e => e.id === tw && e.move === 5), 'under 60% with its first retreat spent it now uses its sixth move (Fault crown)');
  T.close(); }
{ const T = stage({ L, level: 10 }), H = T.H, B = T.B; const tw = H.force({ seed: 6, place: PLACE }).ids[0]; H.force({ clash: false });
  T.near(tw, 6); T.step(1.2); const m = B.body(tw), max = m.maxhp;
  T.X.hitMon(m, Math.ceil(0.8 * max), {}); T.step(0.1);
  ok(T.ev('af:hunt:flee').length === 1 && T.ev('af:hunt:flee')[0].th.join() === '65,30' && T.ev('af:hunt:threshold').length === 2, 'one huge hit through both gates: one flight that spends both');
  T.close(); }
{ const T = stage({ L, level: 10 }), H = T.H, B = T.B; const tw = H.force({ seed: 8, place: PLACE }).ids[0];
  T.near(tw, 6); T.step(1.2); const m = B.body(tw);
  T.X.hitMon(m, m.maxhp * 2, {}); T.step(0.2);
  ok(T.ev('af:hunt:dead').length === 1 && T.ev('af:hunt:flee').length === 0 && T.ev('af:hunt:threshold').length === 0 && !B.body(tw), 'a lethal hit resolves first: dead, no flight, no gate spent');
  ok(T.ev('af:boss:dead').length === 1 && T.ev('af:hunt:dead')[0].trophy === 'Heartwood plate' && T.kills.length === 1, 'one defeat, the Heartwood plate');
  T.close(); }

/* ---------- D2. a trap's stagger and the 20 s of resistance; a camp's boundary ---------- */
{ const M1 = L.AF.pad(1, 'M'), T = stage({ L, level: 10, camp: { x: M1.x + 9, y: M1.y, r: 3 } }), H = T.H, B = T.B; const tw = H.force({ seed: 4, place: PLACE }).ids[0];
  T.near(tw, 5); T.step(1.5); { let q = 0; while ((B.busy(tw) || !B.cast(tw, 0, T.me)) && q++ < 100) T.step(0.1); } T.step(0.3);
  ok(B.stagger(tw, 0.6, { by: 'trap', type: 'T' }) === true && !B.busy(tw) && B.info(tw).pose, 'the first activation of a trap staggers it (its wind-up is lost)');
  ok(T.ev('af:boss:stagger').some(e => e.id === tw && e.by === 'trap' && e.type === 'T'), 'af:boss:stagger says so (by: trap)');
  T.step(5); ok(B.stagger(tw, 0.6, { by: 'trap', type: 'T' }) === false && B.resists(tw, 'T'), 'the same mechanism is resisted for 20 s');
  ok(B.stagger(tw, 0.6, { by: 'trap', type: 'R' }) === true, 'another mechanism still staggers it');
  T.step(15.2); ok(!B.resists(tw, 'T') && B.stagger(tw, 0.6, { by: 'trap', type: 'T' }) === true, 'after 20 s the first one works again');
  /* the pet steps into a camp beside the arena */
  T.step(3, () => T.near(tw, 3)); ok(B.body(tw).aggro, 'it has the pet in its fight');
  const m = B.body(tw); T.me.x = M1.x + 9; T.me.y = M1.y; const h0 = T.hurts.length; let inside = false; T.step(12, () => { if (Math.hypot(m.x - (M1.x + 9), m.y - M1.y) < 3) inside = true; });
  ok(!m.aggro && !inside && !B.busy(tw), 'the chase stops at the camp\'s boundary: aggro dropped, no step inside, no cast');
  ok(T.hurts.slice(h0).every(h => h.t < T.g.t - 10), 'and nothing strikes the pet in the camp once the move in hand has run out'); T.close(); }

/* ---------- E. unload, reload ---------- */
{ const T = stage({ L, level: 10 }), H = T.H, B = T.B; const tw = H.force({ seed: 9, place: PLACE }).ids[0]; H.force({ clash: false });
  T.near(tw, 6); T.step(1.2); let m = B.body(tw); const max = m.maxhp;
  T.X.hitMon(m, Math.round(0.2 * max), {}); T.step(2, () => T.near(tw, 3)); const hp = H.actor(tw).hp, hurts = T.hurts.length;
  B.cast(tw, 3, T.me); T.step(0.5);
  /* unload: the pet goes far away in the middle of a wind-up */
  T.me.x += 300; T.step(1.2); ok(!B.body(tw) && !T.mons.includes(m) && H.actor(tw).hp === hp, 'the pet gone far away: the body is given up, the actor keeps its HP');
  const h2 = T.hurts.length; T.step(3); ok(T.hurts.length === h2, 'the move it was winding up strikes nobody after the unload'); void hurts;
  T.near(tw, 6); T.step(1.2); m = B.body(tw); ok(m && m.hp === hp && m.maxhp === max, 'back again: a new body with the same HP (no heal)');
  T.X.hitMon(m, m.hp - Math.floor(0.6 * max), {}); T.step(0.1); const fled = T.ev('af:hunt:flee').length === 1;
  const save = T.save(), A0 = H.actor(tw); T.close();
  /* reload: a new page, the party two levels' worth stronger */
  const U = stage({ L, level: 40, save, enter: false, t0: 0 }); U.H.enter({ d: 1 }); const A1 = U.H.actor(tw);
  ok(fled && A1 && A1.hp === A0.hp && A1.hpMax === max && A1.used.join() === '65' && A1.fx.lv === 12, 'reloaded in the middle of its flight: HP, the spent gate and the level it was struck at are in the save');
  let guard = 0; while (U.H.actor(tw).route && guard++ < 900) U.step(0.25, () => U.near(tw, 5));
  U.step(2, () => U.near(tw, 4)); const m2 = U.B.body(tw), b2 = U.B.info(tw);
  ok(m2 && m2.maxhp === max && m2.hp === A0.hp && b2.lv === 12 && Math.abs(b2.dmg - L.AF_BOSS.stats(12).dmg) < 1e-9 && U.B.level() === 42, 'its body after the reload: the same health and the blows of level 12, though the party is now level 40 (the hunted boss is a snapshot)');
  ok(U.ev('af:hunt:flee').length === 0 && U.ev('af:hunt:threshold').length === 0, 'the spent gate is not spent again'); U.close(); }

console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
