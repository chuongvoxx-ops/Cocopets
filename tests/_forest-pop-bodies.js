// (AF-pop, W3) Ancient Forest: the population's bodies, on the baked ground and the real world module, behind the stand-in
// engine of tests/_forest-pop-lib.js, with the REAL hunt director for the evacuation. Node only:  node tests/_forest-pop-bodies.js
//   who stands where (roles, calves, pairs, the seam, the perch); the pool's cap; rousing by the species' rule; a kill through
//   the resolver and what it pays; the return as a hidden approach with the due time kept; streaming out and back with HP,
//   ids and lives kept; a level change (idle packs follow, an engaged pack keeps its snapshot, no heal); cliffs; an evacuation
//   with bodies: aggro broken, tells gone, the run out of view, nobody hidden while seen, nothing hurt, home again later.
process.env.AF_SURVEY = '1';   /* (the rules on the survey's own 880 slots; the crowd on top of them: _forest-crowd-rules.js) */
const { world } = require('./_forest-pop-lib');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } return !!c; };
const hyp = Math.hypot, J = v => JSON.stringify(v);
const habOf = (E, d, pad) => E.L.AF_POP.T().habs.find(q => q.d === d && q.pad === pad);
const at = (E, H, dx, dy) => { E.goto(H.x + (dx || 0), H.y + (dy || 0), H.z); };
const of = (E, hab) => E.pop.bodies().filter(m => m.af.hab === hab).sort((a, b) => a.af.n - b.af.n);

/* ---- 1. who stands where ---- */
{ const E = world({ levels: [10, 30, 50] }), T = E.L.AF_POP.T();
  ok(E.pop.level() === 36 && E.FR.matLv() === 18, 'the party [10, 30, 50] is level 36 in the stage; materials drop as on floor 18');
  /* Brinebuck 01-A (6): sentry, feeders, a rester, two calves */
  let H = habOf(E, 1, 'A'); at(E, H, 0, 12); E.run(1.5); let ms = of(E, H.ix);
  ok(ms.length === 6 && ms.every((m, i) => m.af.slot === H.s0 + i && m.type === 'afbrinebuck' && m.af.gen === 0), 'Brinebuck 01-A: six bodies, one a home slot, ids the slots\' own');
  ok(J(ms.map(m => m.af.role)) === J(['sentry', 'feed', 'feed', 'rest', 'calf', 'calf']), `roles: ${ms.map(m => m.af.role).join(', ')}`);
  ok(ms[4].r < ms[0].r && ms[4].maxhp < ms[0].maxhp * 0.6 && ms[4].atkCd > 1e6, 'calves are smaller, weaker, and do not hurt by touch');
  { const P0 = E.pop._dbg.packs.get(H.ix); let still = 0; E.run(60, () => { still = P0.moving ? 0 : still + 1; if (still > 60 * 7) return false; }); }   /* (until its anchor has stood at a corner for seven seconds) */
  ms = of(E, H.ix); const modes = ms.map(m => m.mode);
  ok(modes.includes('sentry') && modes.includes('feed') && modes.includes('rest') && modes.some(q => q[0] === 'k'), `poses seen: ${Array.from(new Set(modes)).join(', ')}`);
  const an = E.pop.anchorOf(H.ix), dS = hyp(ms[0].x - an[0], ms[0].y - an[1]), dF = hyp(ms[1].x - an[0], ms[1].y - an[1]), dC = Math.max(hyp(ms[4].x - an[0], ms[4].y - an[1]), hyp(ms[5].x - an[0], ms[5].y - an[1]));
  ok(dS > dF + 0.3 && dC < dF, /* (AF-int: a feeder may be moved a step out, off a Traverse socket) */ `the sentry stands apart (${dS.toFixed(1)} tiles from the herd's middle, a feeder ${dF.toFixed(1)}), the calves inside (${dC.toFixed(1)})`);
  ok(ms.every(m => !m.aggro), 'twelve tiles away nobody is roused');
  /* the patrol triangle: authored, fixed, on the pack's own ground, and walked by the clock */
  const tri = E.pop._dbg.tri(H), tri2 = E.pop._dbg.tri(H); ok(tri.length === 3 && J(tri) === J(tri2) && tri.every(p => hyp(p[0] - H.x, p[1] - H.y) <= 3.7 && E.W.canStand(p[0], p[1], 0, 0.45)), 'the pack\'s patrol triangle: three fixed, standable corners within 3.6 tiles of the pack centre');
  const P = E.pop._dbg.packs.get(H.ix), seen = new Set(); for (let t = 0; t < P.cyc * 1000; t += 500) { E.pop._dbg.anchor(P, t); for (let k = 0; k < 3; k++) if (hyp(P.ax - tri[k][0], P.ay - tri[k][1]) < 0.01) seen.add(k); } ok(seen.size === 3 && P.cyc > 30, `its anchor visits all three corners in a round of ${P.cyc.toFixed(0)} s, as a function of the forest clock (a hidden pack advances by timestamp)`);
  /* Saltstilt 01-C: pairs */
  H = habOf(E, 1, 'C'); at(E, H, 0, 12); E.run(4); ms = of(E, H.ix);
  ok(ms.length === 5 && ms.every(m => m.af.role === 'fish'), 'Saltstilt 01-C: five, fishing');
  ok(hyp(ms[0].x - ms[1].x, ms[0].y - ms[1].y) < 1.9 && hyp(ms[2].x - ms[3].x, ms[2].y - ms[3].y) < 1.9 && ms[0].pack === ms[1].pack && ms[2].pack === ms[3].pack && ms[0].pack !== ms[2].pack, `in pairs: partners ${hyp(ms[0].x - ms[1].x, ms[0].y - ms[1].y).toFixed(1)} and ${hyp(ms[2].x - ms[3].x, ms[2].y - ms[3].y).toFixed(1)} tiles apart, roused as pairs`);
  /* Lockclaw 01-F: round the seam */
  H = habOf(E, 1, 'F'); at(E, H, 0, -12); E.run(8); ms = of(E, H.ix); const seam = ms.filter(m => m.af.role === 'shelter');
  ok(ms.length === 5 && seam.length === 4 && seam.every(m => hyp(m.x - H.ox, m.y - H.oy) < 2.4 && m.mode === 'shelter'), `Lockclaw 01-F: four shelter within ${Math.max(...seam.map(m => hyp(m.x - H.ox, m.y - H.oy))).toFixed(1)} tiles of the seam, one forages`);
  ok(seam.every(m => typeof m.guardFn === 'function' && Math.abs(m.afClaw) === 1), 'each with its armour and its large claw on a side of its own');
  /* Capback 04-A: at a mushroom bed; Reedvolt 04-C: after a fish; Veilwing 04-D: perched */
  H = habOf(E, 4, 'A'); at(E, H, 0, 12); E.run(2); ms = of(E, H.ix); const Pc = E.pop._dbg.packs.get(H.ix);
  ok(ms.length === 6 && ms[0].af.role === 'sentry' && ms.slice(1).every(m => m.af.role === 'feed'), 'Capback 04-A: six, one on watch, five foraging'); ok(Pc.beds && Pc.beds.length >= 1, `its mushroom beds: ${Pc.beds.length} within reach (the survey's gather pads)`);
  H = habOf(E, 4, 'C'); at(E, H, 0, 12); E.run(3); ms = of(E, H.ix); const Pr = E.pop._dbg.packs.get(H.ix);
  ok(ms.length === 6 && ms.every(m => m.af.role === 'play') && Pr.fish, 'Reedvolt 04-C: six at play after a fish');
  H = habOf(E, 4, 'D'); at(E, H, 0, 12); E.run(3); ms = of(E, H.ix);
  ok(ms.length === 6 && ms.every(m => m.mv === 1 && m.z > 1 && m.mode === 'hang'), 'Veilwing 04-D: six hanging on their high perches (fliers, drawn up)');
  ok(ms.every(m => !m.mark), 'grazing or hanging, they show no element'); E.W.place(E.me, ms[0].x + 3, ms[0].y, H.z); E.aggroPack(ms[0]); E.run(0.5); ok(ms[0].aggro && ms[0].mark && ms[0].mark.el === 'light', 'roused, each carries its own element as its mark (the game\'s reaction system)');
  ok(E.pop.stats.peak <= 48 && E.mons.length === E.pop.count(), `bodies in the engine: ${E.pop.count()} now, ${E.pop.stats.peak} at most (cap 48)`);
  ok(E.pop.census().total === 880 && E.pop.census().alive === 880, 'and 880 records all the while'); }

/* ---- 2. rousing, a kill, the return ---- */
{ const E = world({ levels: [36] }), H = habOf(E, 1, 'A'); at(E, H, 0, 12); E.run(1); let ms = of(E, H.ix); const ev = []; for (const k of ['af:pop:dead', 'af:kill', 'af:pop:arrive', 'af:pack:aggro', 'af:pack:calm']) E.AF.on(k, p => ev.push([k, p]));
  /* a calf approached: the adults rouse (they defend it), not because the pet is near them */
  const calf = ms[4], ad = ms[1]; E.W.place(E.me, calf.x + 3.2, calf.y, H.z); E.run(0.6); ms = of(E, H.ix);
  ok(ms.filter(m => !m.af.calf).some(m => m.aggro) && E.pop.pack(H.ix).state === 'engaged', 'the pet 3 tiles from a calf: the adults are roused, the pack is engaged');
  ok(ev.filter(e => e[0] === 'af:pack:aggro').length === 1, 'af:pack:aggro once');
  /* kill one through the resolver */
  const v = ms[1], xp0 = E.g.xp, slot = v.af.slot; E.hitMon(v, v.hp + 1, {}); E.hitMon(v, 50, {}); E.killMon(v);
  const dead = ev.filter(e => e[0] === 'af:pop:dead');
  ok(dead.length === 1 && dead[0][1].slot === slot && dead[0][1].tx === 'pk' + slot + 'g0' && dead[0][1].fl === 0 && Math.abs(dead[0][1].z - H.z) < 1.1 && dead[0][1].sp === 0, 'a body killed through hitMon: af:pop:dead once, with the slot, the floor and the height it fell at (struck again and killed again: still once)');
  ok(E.g.xp > xp0 && E.kills.length === 1 && Math.abs(E.kills[0].xp - v.xp) < 1e-9, 'the engine\'s own kill rules then pay its experience (onKill hands them the rest)');
  ok(E.pop.slot(slot).state === 'dead' && E.pop.bodyOf(slot) === null && E.pop.count() === E.mons.filter(m => !m.dead).length, 'its record is defeated, its body gone');
  /* hurt another, walk away: the pack calms, nothing heals */
  const w = ms[2]; E.hitMon(w, w.maxhp * 0.6, {}); const frac = w.hp / w.maxhp; at(E, H, 0, 26); E.run(9);
  ok(E.pop.pack(H.ix).state === 'home' && ev.filter(e => e[0] === 'af:pack:calm').length === 1, 'the pet gone 26 tiles: the pack calms (a safe disengagement)');
  ok(Math.abs(E.pop.slot(w.af.slot).hp - frac) < 0.002, `the hurt one keeps its ${Math.round(frac * 100)}%: no heal on disengaging`);
  /* the return: due at 90 s + stagger; the pet standing in the territory defers it, the due time kept; then a hidden approach */
  const due = E.pop.slot(slot).dueAt, refill = E.pop.slot(slot).refill; ok(Math.abs(due - (dead[0][1].t + refill)) < 1, `due ${(refill / 1000).toFixed(0)} s after the kill`);
  let inSight = 0, firstSeen = null; at(E, H, 0, 3); E.run(refill / 1000 - (E.clock() - dead[0][1].t) / 1000 + 6.5, () => { const b = E.pop.bodyOf(slot); if (b && !firstSeen) { firstSeen = [b.x, b.y]; if (E.pop.inView(b.x, b.y, 0)) inSight++; } });
  const arr = ev.filter(e => e[0] === 'af:pop:arrive'), df = E.pop.core.stats.deferred;
  if (arr.length) ok(arr[0][1].due === due && firstSeen && inSight === 0 && hyp(firstSeen[0] - E.me.x, firstSeen[1] - E.me.y) >= 7.5, `past its due time with the pet standing in the territory: it came as a hidden approach, set down out of sight ${firstSeen && hyp(firstSeen[0] - E.me.x, firstSeen[1] - E.me.y).toFixed(1)} tiles (over 15 m) from the pet, its due time on the event`);
  else ok(E.pop.slot(slot).state === 'dead' && E.pop.slot(slot).dueAt === due && df.sight + df.near + df.fight > 0, `past its due time with the pet standing in the territory: deferred (${df.fight} in a fight, ${df.sight} in sight, ${df.near} near), the due time unchanged`);
  at(E, H, 0, 30); E.run(62); ok(E.pop.slot(slot).state === 'alive' && E.pop.slot(slot).gen === 1 && ev.filter(e => e[0] === 'af:pop:arrive').length === 1 && ev.filter(e => e[0] === 'af:pop:arrive')[0][1].due === due, 'the pet away: it is back once the fight is 45 s over, once, a new life, its original due time kept');
  /* a body that arrives while the pet watches from a distance walks in from out of sight */
  at(E, H, 0, 12); E.run(1.5); const b2 = E.pop.bodyOf(slot); ok(b2 && b2.af.gen === 1 && b2.hp === b2.maxhp, 'seen again: its body is of the new life, whole'); }

/* ---- 3. streaming, the pool, levels ---- */
{ const E = world({ levels: [20] }), H = habOf(E, 1, 'I'); at(E, H, 0, 10); E.run(1); let ms = of(E, H.ix); const m0 = ms[1], slot = m0.af.slot;
  E.hitMon(m0, m0.maxhp * 0.55, { noAggro: true }); const f0 = m0.hp / m0.maxhp, hp20 = m0.maxhp;
  /* far away: the bodies are given back, the records keep what they had */
  const far = habOf(E, 5, 'A'); at(E, far, 0, 10); E.run(1.2);
  ok(of(E, H.ix).length === 0 && !E.pop._dbg.packs.has(H.ix), 'the pet in district 05: the pack of 01-I has no bodies and does not think'); ok(Math.abs(E.pop.slot(slot).hp - f0) < 0.002, 'its hurt member\'s record holds its HP fraction');
  ok(E.pop.count() <= 48 && E.pop.bodies().every(m => [5, 4].includes(E.pop.slot(m.af.slot).d)), `bodies now: ${E.pop.count()}, all of the district the pet is in`);
  /* the level rises while it is away; back: the body is the same slot, the same life, the same fraction, at the new level's numbers */
  E.party[0].p.dlv = 60; E.run(1.5); ok(E.pop.level() === 60, 'the pet levels to 60: L is 60');
  at(E, H, 0, 10); E.run(1.2); const m1 = E.pop.bodyOf(slot);
  ok(m1 && m1 !== m0 && m1.af.slot === slot && m1.af.gen === 0 && Math.abs(m1.hp / m1.maxhp - f0) < 0.002, 'back at 01-I: the same slot, the same life, the same HP fraction (not healed)');
  const k20 = E.pop._dbg.kOf(20), k60 = E.pop._dbg.kOf(60); ok(Math.abs(m1.maxhp / hp20 - k60.hp / k20.hp) < 1e-6 && m1.maxhp > hp20 * 3, `scaled once from the Tower's floor table: floor ${k20.n} -> ${k60.n}, health x${(m1.maxhp / hp20).toFixed(1)}`);
  /* engaged: the snapshot */
  E.aggroPack(m1); E.W.place(E.me, m1.x + 3, m1.y, H.z); E.run(0.5); const lvE = E.pop.pack(H.ix).level, hpE = m1.maxhp, fE = m1.hp / m1.maxhp; E.party[0].p.dlv = 100; E.run(1.5);
  ok(E.pop.level() === 100 && E.pop.pack(H.ix).state === 'engaged' && E.pop.pack(H.ix).level === lvE && m1.maxhp === hpE, 'the level changes in the fight: the engaged pack keeps the numbers it was roused with');
  const idle = E.pop.bodies().find(m => m.af.hab !== H.ix && !m.aggro); ok(!idle || idle.af.L === 100, 'an idle pack beside it follows at once');
  at(E, H, 0, 28); E.run(10); const m2 = E.pop.bodyOf(slot); ok(E.pop.pack(H.ix).state === 'home' && E.pop.pack(H.ix).level === 100 && (!m2 || (m2.af.L === 100 && Math.abs(m2.hp / m2.maxhp - fE) < 0.01)), 'once it has calmed it takes the new level, its HP fraction as it was');
  /* the pool */
  const E2 = world({ levels: [20], view: [1600, 1200], pool: 10 }); at(E2, habOf(E2, 1, 'I'), 0, 0); E2.run(2);
  if (E2.pop.count() !== 10) console.log('   pool', E2.pop.count(), JSON.stringify(E2.pop.stats), [...E2.pop._dbg.want]);
  const ret0 = E2.pop.stats.retired; E2.run(4);
  ok(E2.pop.count() === 10 && E2.pop.stats.peak === 10 && E2.pop.stats.retired === ret0 && E2.pop._dbg.want.size >= 3, `a pool of 10 with ${E2.pop._dbg.want.size} packs in the live ring: 10 bodies, never more, and no churn once the nearest packs have them (${ret0} swapped for nearer ones at the start)`);
  ok(E2.pop.census().total === 880, 'the rest are records'); }

/* ---- 4. cliffs: a ground animal turns back; provoked it goes round by the walk rule and comes home the way it went ---- */
{ const E = world({ levels: [36] }), H = habOf(E, 1, 'A'); at(E, H, 0, 12); E.run(1); const m = of(E, H.ix)[1];
  /* its place is set beyond the edge of its ground: it walks to the edge and stops there */
  let edge = null; for (let r = 4; r < 40 && !edge; r += 0.5) for (let i = 0; i < 16 && !edge; i++) { const a = i / 16 * 6.283, x = H.x + Math.cos(a) * r, y = H.y + Math.sin(a) * r, h = E.W.h(x, y, 0); if (h == null || Math.abs(h - H.z) > 1.5) edge = [x, y, r, a]; }
  ok(!!edge, `an edge of its ground lies ${edge && edge[2]} tiles from the pack centre`);
  const p0 = E.pop._dbg.place; let stoodOff = true, z0 = E.W.zOf(m); E.pop.C.LEASH = 99;
  E.run(14, () => { m.af.tx = edge[0] + Math.cos(edge[3]) * 2; m.af.ty = edge[1] + Math.sin(edge[3]) * 2; const h = E.W.h(m.x, m.y, 0); if (h == null || Math.abs(E.W.zOf(m) - z0) > 1.01 * 3) stoodOff = false; });
  ok(stoodOff && E.W.canStand(m.x, m.y, 0, 0.2) && Math.abs(E.W.zOf(m) - H.z) <= 3, `sent toward a point beyond the edge, it stays on walked ground (it ends ${hyp(m.x - edge[0], m.y - edge[1]).toFixed(1)} tiles short, at ${E.W.zOf(m)} m)`);
  /* roused, led away, then left: it returns by its crumbs */
  const E2 = world({ levels: [36] }), H2 = habOf(E2, 1, 'I'); at(E2, H2, 0, 10); E2.run(1); const q = of(E2, H2.ix)[1]; E2.aggroPack(q); E2.W.place(E2.me, q.x + 2, q.y, H2.z); E2.inv = 9;
  E2.run(3, i => { E2.W.place(E2.me, E2.me.x + 0.045, E2.me.y, H2.z); }); const led = hyp(q.x - H2.x, q.y - H2.y), crumbs = q.af.crumbs.length / 2;
  E2.me.ride = {}; E2.run(0.5); ok(!q.aggro && q.af.ret && crumbs >= 2, `led ${led.toFixed(1)} tiles from home, then the pet is carried off: it gives up and turns for home with ${crumbs} crumbs of its way`);
  E2.me.ride = null; at(E2, H2, 0, 11); E2.run(12, () => { q.af.calmT = 1; }); ok(hyp(q.x - q.af.tx, q.y - q.af.ty) < 1.2 && !q.af.ret, 'and is back at its place'); }

/* ---- 5. evacuation with bodies, the real director ---- */
{ const E = world({ levels: [36] }), T = E.L.AF_POP.T(), H = habOf(E, 1, 'I'); at(E, H, 0, 9); E.run(1.5); E.inv = 0;
  const ev = []; for (const k of ['af:evac:start', 'af:evac:done', 'af:evac:back', 'af:hunt:hold', 'af:hunt:arrive']) E.AF.on(k, p => ev.push([k, p, E.clock()]));
  ok(!!E.hunt && typeof E.hunt.force === 'function', 'the hunt director is in the stage');
  /* rouse the pack in view and let one begin a tell, then a boss is announced for district 01 */
  let ms = of(E, H.ix); const a = ms[1]; E.aggroPack(a); E.W.place(E.me, a.x + 3, a.y, H.z); a.cd = 0; let told = false; E.run(2, () => { if (E.zones.some(z => z.src === a)) { told = true; return false; } });
  const before = E.pop.bodies().filter(m => E.pop.slot(m.af.slot).d === 1).length, hurt0 = E.hurts.length, hpRec = ms.map(m => m.hp / m.maxhp);
  const visBefore = ms.filter(m => E.pop.inView(m.x, m.y, 0)).length;
  E.hunt.force({ place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] });
  const held = E.hunt.holds().filter(h => h.d === 1).map(h => h.hab);
  ok(told && held.includes(H.ix) && before > 0, `a boss takes district 01 with the pack of 01-I roused and telling (${held.length} territories held, ${visBefore} of its bodies in view)`);
  let hidInView = 0, aggroAfter = 0, tellsAfter = 0, maxT = 0, frames = 0, fleeModes = 0; const t0 = E.clock(), seen = new Set(ms);
  const ret0 = E.pop._dbg.retire; let lastVis = new Map();
  E.run(8, () => { frames++; const dt = E.clock() - t0; for (const m of seen) { if (m.afGone && !m._chk) { m._chk = 1; if (lastVis.get(m)) hidInView++; } if (!m.afGone) lastVis.set(m, E.pop.inView(m.x, m.y, 0)); }
    if (dt > 2100) { for (const m of E.pop.bodies()) if (held.includes(m.af.hab)) { if (m.aggro) aggroAfter++; if (m.mode === 'run') fleeModes++; } if (E.zones.some(z => z.src && z.src.af && held.includes(z.src.af.hab))) tellsAfter++; }
    if (of(E, H.ix).length) maxT = dt; });
  const st = ev.filter(e => e[0] === 'af:evac:start' && held.includes(e[1].hab)), dn = ev.filter(e => e[0] === 'af:evac:done' && held.includes(e[1].hab));
  ok(st.length === held.length && st.every(e => e[1].delay < 2000), `every held pack was told to go inside the 2 s stagger (${st.map(e => e[1].delay).join(', ')} ms)`);
  ok(aggroAfter === 0 && tellsAfter === 0, 'after the stagger no body of a held pack is roused and none of their tells is on the ground');
  ok(E.hurts.length === hurt0, 'nothing they had begun lands: the pet is not hurt');
  ok(hidInView === 0, 'no body was taken away while it could be seen: each ran out of view first');
  ok(of(E, H.ix).length === 0 && maxT > 0 && maxT < 6500, `the pack's visible flight took ${(maxT / 1000).toFixed(1)} s`);
  ok(dn.length === held.length && held.every(h => E.pop.pack(h).state === 'away'), 'all of them are away now, in their refuges');
  const c = E.pop.census(); ok(c.total === 880 && c.here[1] === 67 - held.reduce((s, h) => s + T.habs[h].n, 0) && c.away >= held.reduce((s, h) => s + T.habs[h].n, 0), `census 880: district 01 holds ${c.here[1]} of its 67, ${c.away} are in refuges, none next door`);
  ok(ms.every((m, i) => Math.abs(E.pop.slot(m.af.slot).hp - hpRec[i]) < 0.002), 'their HP is what it was');
  ok(E.pop.bodies().every(m => !held.includes(m.af.hab)), 'no body stands in a held territory'); ok(E.pop.displaced().length >= held.length && E.pop.pack(H.ix).refuge, 'displaced(): the map can show where they went');
  /* the boss leaves; fifteen seconds later, in waves, they come home: never set down in sight */
  const act = E.hunt.roster().find(r => r.d === 1); E.hunt.damage(act.id, act.hpMax * 0.36, { by: 'player' });
  let popIn = 0; const known = new Set(E.pop.bodies()); E.run(150, () => { for (const m of E.pop.bodies()) if (!known.has(m)) { known.add(m); if (held.includes(m.af.hab) && E.pop.inView(m.x, m.y, 0)) popIn++; } if (!E.hunt.holds().some(h => h.d === 1) && of(E, H.ix).length >= 4) return false; });
  const bk = ev.filter(e => e[0] === 'af:evac:back' && held.includes(e[1].hab));
  ok(bk.length === held.length && held.every(h => ['home', 'engaged'].includes(E.pop.pack(h).state)), `the holds end and the ${bk.length} packs are home (${((bk[0][2] - t0) / 1000).toFixed(0)} s and ${((bk[bk.length - 1][2] - t0) / 1000).toFixed(0)} s after the boss came)`);
  ok(popIn === 0, 'no returning body was set down in view (hidden approaches)'); ok(of(E, H.ix).length >= 4, `the pack of 01-I has bodies again (${of(E, H.ix).length})`);
  ok(E.pop.census().total === 880 && E.pop.census().here[1] === 67, 'census 880, district 01 whole again'); }

console.log(bad ? `${bad} of ${n} FAILED` : `forest pop bodies: ${n} checks passed`);
process.exit(bad ? 1 : 0);
