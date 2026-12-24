// (AF-species, W3) Ancient Forest: the seven species and the population's bodies, on the baked ground and the real
// world module, behind a stand-in engine (tests/_forest-pop-lib.js says exactly what it stands in for). Node only:
//   node tests/_forest-species.js
// Each species' attack is measured against the brief's stated timings and ranges (the tell's seconds from the zone's birth to
// its strike, the reach of the strike, the recovery), its counter is tried, and nothing lands across a floor. Then the bodies:
// who stands where (roles, calves, pairs, the seam), rousing, a kill and what it pays, the respawn's hidden approach, the pool,
// streaming out and back with the HP kept, a level change, and an evacuation with bodies under the real hunt director.
// The same species on the real engine: tests/_forest-pop-play.js (browser).
const { world } = require('./_forest-pop-lib');
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } return !!c; };
const DT = 1 / 60, hyp = Math.hypot, near = (a, b, e) => Math.abs(a - b) <= (e == null ? DT + 1e-6 : e), f2 = v => (+v).toFixed(2);

/* a forest with the pet standing at a pack of one species, one body of it left, facing the pet at a distance */
function one(spId, o) {
  o = o || {}; const E = world({ levels: o.levels || [36], seed: o.seed || 7 }), D = E.D, sp = D.species.findIndex(s => s.id === spId);
  const H = E.L.AF_POP.T().habs.find(q => q.sp === sp && (spId === 'cinderquill' || [1, 4, 5].includes(q.d)) && (o.hab == null || q.ix === o.hab));
  E.goto(H.x, H.y, H.z); E.run(0.5);
  const all = E.pop.bodies().filter(m => m.af.hab === H.ix), m = all.find(q => !q.af.calf && q.af.n === (o.n == null ? 1 : o.n)) || all[0];
  for (const q of E.pop.bodies()) if (q !== m) E.pop._dbg.retire(q, 'test'); E.pop.C.POOL = 1; E.run(0.05);
  m.aggro = false; E.pop._dbg.strip(m); m.afAtk = null; E.hurts.length = 0; E.texts.length = 0;
  E.inv = 0; E.H = H; E.m = m; E.N = E.L.AF_SPECIES.N[spId]; E.home = hyp(H.x - m.x, H.y - m.y) > 1 ? Math.atan2(H.y - m.y, H.x - m.x) : 0;   /* (the bearing with the most room: toward the pad's middle) */
  /* the pet set down at a distance and a bearing from the monster, on the pack's own ground */
  E.petAt = (d, a) => { a = (a || 0) + E.home; E.W.place(E.me, m.x + Math.cos(a) * d, m.y + Math.sin(a) * d, H.z); E.me.z = 0; };
  /* rouse it, let it start its attack, and report the tell: the zone, when it was born, when it struck */
  E.attack = (d, a, max) => { E.petAt(d, a); m.aggro = true; m.cd = 0; m.afAtk = null; E.hurts.length = 0; const seen = new Map(); let first = null;
    E.run(max || 6, () => { for (const z of E.zones) if (z.src === m && z.kind === 'warn' && !seen.has(z)) { const rec = { z, born: E.g.t - DT, shape: z.shape || 'circle', len: z.len, w: z.w, r: z.r, a: z.a, spread: z.spread, x: z.x, y: z.y, life0: z.max, struck: null }; seen.set(z, rec); if (!first) first = rec; if (z.fn) { const f0 = z.fn; z.fn = () => { rec.struck = E.g.t; f0(); }; } } if (E.after && E.after() === false) return false; });
    return { first, zones: Array.from(seen.values()) }; };
  return E;
}

/* ---------- Brinebuck: paws twice, charges 9 m after 0.85 s, then turns slowly for 1.1 s ---------- */
{ const E = one('brinebuck'), m = E.m, x0 = () => [m.x, m.y]; let start = null, endT = null, endP = null, turnEnd = null, modes = new Set(), paws = 0, lastMode = '';
  E.after = () => { if (m.mode !== lastMode) { if (m.mode === 'paw1' || m.mode === 'paw2') paws++; lastMode = m.mode; } modes.add(m.mode); const a = m.afAtk; if (a && a.k === 'charge' && !start) start = { t: E.g.t - DT, p: [m.x, m.y] }; if (start && !endT && a && a.k === 'turn') { endT = E.g.t; endP = x0(); } if (endT && !turnEnd && !m.afAtk) { turnEnd = E.g.t; return false; } };
  const r = E.attack(3.0, 0), z = r.first, me0 = [E.me.x, E.me.y];
  ok(z && z.shape === 'line' && near(z.len, 4.5, 1e-9) && near(z.life0, 0.85, 1e-9), `Brinebuck: its tell is a lane 4.5 tiles (9 m) long for 0.85 s (${z && f2(z.len)} tiles, ${z && z.life0} s)`);
  ok(z && near(z.struck - z.born, 0.85), `the charge begins 0.85 s after the tell (${z && f2(z.struck - z.born)} s)`);
  ok(paws === 2 && modes.has('paw1') && modes.has('paw2'), `it paws twice in the tell (${paws} pawing poses)`);
  ok(start && endP && near(hyp(endP[0] - start.p[0], endP[1] - start.p[1]), 4.5, 0.02), `it charges 4.5 tiles = 9 m (${endP && f2(hyp(endP[0] - start.p[0], endP[1] - start.p[1]))})`);
  ok(turnEnd && near(turnEnd - endT, 1.1), `then turns for 1.1 s before it can act again (${turnEnd && f2(turnEnd - endT)} s)`); ok(modes.has('charge') && modes.has('turn') && modes.has('turn2'), 'poses: charge, turn (its back to you), the last of the turn');
  ok(E.hurts.length === 1 && E.hurts[0].src === m && near(E.hurts[0].d, m.dmg * 1.3, 1e-6) && !E.hurts[0].contact, 'a pet standing in the lane is hit once, by the charge (1.3 x its blow), through hurtPet with the stag as its source');
  /* the counter: sidestep */
  const E2 = one('brinebuck'); let moved = false; E2.after = () => { const a = E2.m.afAtk; if (a && a.k === 'paw' && !moved && E2.g.t - a.t0 > 0.5) { moved = true; E2.W.place(E2.me, E2.me.x - Math.sin(a.a) * 1.6, E2.me.y + Math.cos(a.a) * 1.6, E2.H.z); } if (moved && !E2.m.afAtk) return false; };
  E2.attack(3.0, 0); ok(moved && E2.hurts.filter(h => !h.contact).length === 0, 'a sidestep of 1.6 tiles during the tell: the charge runs past (the aim was committed at the tell\'s start)');
  ok(E2.m.atkCd > 0, 'and while it turns it does not hurt by touch (the flank is open)'); }

/* ---------- Saltstilt: the bill folds back 0.65 s, then two 4 m thrusts 0.4 s apart; move past its high knee ---------- */
{ const E = one('saltstilt'), m = E.m; let rested = false; E.after = () => { if (m.afAtk && m.afAtk.k === 'rest') rested = true; if (rested && !m.afAtk) return false; };
  const r = E.attack(1.5, 0.3), a = r.zones[0], b = r.zones[1];
  ok(r.zones.length === 2 && a.shape === 'line' && b.shape === 'line', 'Saltstilt: two thrusts, each with its own lane');
  ok(a && near(a.life0, 0.65, 1e-9) && near(a.struck - a.born, 0.65), `the first lands 0.65 s after the bill folds back (${a && f2(a.struck - a.born)} s)`);
  ok(b && near(b.struck - a.struck, 0.4), `the second 0.4 s after the first (${b && f2(b.struck - a.struck)} s)`);
  const reach = z => hyp(z.x + Math.cos(z.a) * z.len - m.x, z.y + Math.sin(z.a) * z.len - m.y); ok(a && near(reach(a), 2, 0.02) && near(reach(b), 2, 0.02), `each reaches 2 tiles = 4 m from the bird (${a && f2(reach(a))}, ${b && f2(reach(b))})`);
  ok(E.hurts.length === 2 && E.hurts.every(h => h.src === m && near(h.d, m.dmg, 1e-6)), 'a pet that stands still in the lane takes both');
  ok(a && Math.abs(E.L.AF_SPECIES.angTo(a.a, b.a)) <= 0.611, 'the second thrust turns after the pet by no more than 35 degrees');
  /* the counter: inside its knee */
  const E2 = one('saltstilt'); let r2 = false; E2.after = () => { if (E2.m.afAtk && E2.m.afAtk.k === 'rest') r2 = true; if (r2 && !E2.m.afAtk) return false; };
  let stepped = false; const af0 = E2.after; E2.after = () => { const k = E2.m.afAtk; if (k && k.k === 'fold' && !stepped && E2.g.t - k.t0 > 0.3) { stepped = true; E2.W.place(E2.me, E2.m.x + Math.cos(E2.home) * 0.12, E2.m.y + Math.sin(E2.home) * 0.12, E2.H.z); } return af0(); };
  E2.attack(1.5, 0); ok(stepped && E2.hurts.filter(h => !h.contact).length === 0, 'stepped in past its knee (within 1.1 m of it): neither thrust can reach'); }

/* ---------- Lockclaw: the large claw closes 0.95 s, then a 100 degree, 4 m slam; circle to the small claw ---------- */
{ const E = one('lockclaw', { n: 0 }), m = E.m; E.after = () => { if (m.afAtk && m.afAtk.k === 'rest') return false; };
  const r = E.attack(1.4, 0), z = r.first;
  ok(z && z.shape === 'cone' && near(z.len, 2, 1e-9) && near(z.spread * 2 * 180 / Math.PI, 100, 1e-6) && near(z.life0, 0.95, 1e-9), `Lockclaw: its tell is an arc of 100 degrees, 2 tiles (4 m) deep, for 0.95 s (${z && f2(z.spread * 360 / Math.PI)} deg, ${z && z.len} tiles)`);
  ok(z && near(z.struck - z.born, 0.95), `the slam lands 0.95 s after the claw begins to close (${z && f2(z.struck - z.born)} s)`);
  ok(E.hurts.length === 1 && near(E.hurts[0].d, m.dmg * 1.4, 1e-6) && E.hurts[0].o && E.hurts[0].o.ground, 'a pet in the arc is hit once (1.4 x), as ground harm: a jump clears it');
  ok(z && Math.abs(E.L.AF_SPECIES.angTo(m.afA, z.a) - m.afClaw * 0.35) < 1e-6, 'the arc leans to its large claw\'s side');
  /* the counter: the small claw's side */
  const E2 = one('lockclaw', { n: 0 }), m2 = E2.m; let went = false; E2.after = () => { const k = m2.afAtk; if (k && k.k === 'close' && !went) { went = true; const a2 = m2.afA - m2.afClaw * 1.45; E2.W.place(E2.me, m2.x + Math.cos(a2) * 1.3, m2.y + Math.sin(a2) * 1.3, E2.H.z); } if (k && k.k === 'rest') return false; };
  E2.attack(1.4, 0); ok(went && E2.hurts.length === 0, 'circled to the small claw\'s side during the tell: the slam misses');
  ok(m2.guardFn(m2, {}) === 1, 'and from there it has no armour (a hit lands whole)'); E2.W.place(E2.me, m2.x + Math.cos(m2.afA) * 1.2, m2.y + Math.sin(m2.afA) * 1.2, E2.H.z); ok(m2.guardFn(m2, {}) === 0.5, 'from the front its shell halves a hit');
  const hp0 = m2.hp; E2.hitMon(m2, 100, {}); ok(near(hp0 - m2.hp, 50, 1e-6), '(through the resolver\'s own guard hook)');
  /* jump */
  const E3 = one('lockclaw', { n: 0 }); E3.after = () => { const k = E3.m.afAtk; if (k && k.k === 'close') E3.me.z = 0.8; if (k && k.k === 'rest') return false; }; E3.attack(1.4, 0); ok(E3.hurts.length === 0, 'a pet in the air over the slam is not hit'); }

/* ---------- Capback: three mushrooms inflate 1 s, a 3 m rear cloud for 2 s; the snout is safe, the inhale can be interrupted ---------- */
{ const E = one('capback'), m = E.m; let cloud = null, gone = null; E.after = () => { const c = E.zones.find(z => z.kind === 'poison' && z.src === m); if (c && !cloud) cloud = { born: E.g.t - DT, r: c.r, x: c.x, y: c.y }; if (cloud && !c && !gone) { gone = E.g.t; return false; } };
  const r = E.attack(1.6, 0, 8), z = r.first;
  ok(z && z.shape === 'circle' && near(z.r, 1.5, 1e-9) && near(z.life0, 1.0, 1e-9), `Capback: its tell is a disc of 1.5 tiles (3 m) for 1 s (${z && z.r} tiles)`);
  ok(z && near(z.struck - z.born, 1.0), `the cloud comes 1 s after the mushrooms begin to swell (${z && f2(z.struck - z.born)} s)`);
  ok(cloud && gone && near(gone - cloud.born, 2.0, 2 * DT) && near(cloud.r, 1.5, 1e-9), `and hangs for 2 s, 3 m wide (${cloud && gone && f2(gone - cloud.born)} s)`);
  ok(z && hyp(z.x - m.x, z.y - m.y) > 0.9 && hyp(z.x - E.me.x, z.y - E.me.y) < 1.5, 'it lies behind the tapir, on the side it has turned to the pet');
  ok(E.hurts.length >= 4 && E.hurts.every(h => h.src === m && h.o && h.o.dot && h.o.ground), `a pet standing in the cloud is hurt as long as it stands there (${E.hurts.length} ticks), with the tapir as the source`);
  ok(E.L.AF_SPECIES.N.capback.caps === 3, 'three mushrooms');
  /* the snout: the far side */
  const E2 = one('capback'), m2 = E2.m; let moved = false, done = null; E2.after = () => { const k = m2.afAtk; if (k && k.k === 'inflate' && !moved) { moved = true; E2.W.place(E2.me, m2.x - Math.cos(E2.home) * 1.3, m2.y - Math.sin(E2.home) * 1.3, E2.H.z); } const c = E2.zones.find(z => z.kind === 'poison'); if (c) done = 1; if (done && !c) return false; };
  E2.attack(1.6, 0, 8); ok(moved && E2.hurts.length === 0, 'at its snout (the far side) the cloud does not reach');
  /* interrupt */
  const E3 = one('capback'), m3 = E3.m; let hitIt = false, waited = 0; E3.after = () => { const k = m3.afAtk; if (k && k.k === 'inflate' && !hitIt && E3.g.t - k.t0 > 0.4) { hitIt = true; E3.hitMon(m3, m3.maxhp * 0.06, {}); } if (hitIt && (!m3.afAtk || m3.afAtk.k === 'rest')) { waited += DT; if (waited > 2.5) return false; } };
  E3.attack(1.6, 0, 4); ok(hitIt && !E3.zones.some(z => z.kind === 'poison') && E3.hurts.length === 0 && E3.texts.some(t => /Interrupted/.test(t.s)), 'struck for 6% of its health while it inhales: no cloud'); }

/* ---------- Reedvolt: gold whiskers mark an 8 m zigzag 0.9 s, then it slides through twice; the inside corner is safe ---------- */
{ const E = one('reedvolt'), m = E.m; let passes = 0, k0 = '', path = null, slideT = [], rest = false; E.after = () => { const a = m.afAtk; if (a && a.pts) path = a.pts; const k = a ? a.k : ''; if (k !== k0) { if (k === 'slide') { passes++; slideT.push(E.g.t); } k0 = k; } if (a && a.k === 'rest') rest = true; if (rest && !m.afAtk) return false; };
  const r = E.attack(2.2, 0.2, 8), zs = r.zones, total = zs.reduce((s, z) => s + z.len, 0), last = zs.find(z => z.struck);
  ok(zs.length === 4 && zs.every(z => z.shape === 'line' && near(z.life0, 0.9, 1e-9)) && near(total, 4, 1e-9), `Reedvolt: four lanes mark a zigzag of 4 tiles = 8 m for 0.9 s (${f2(total)} tiles)`);
  ok(last && near(last.struck - last.born, 0.9), `it slides 0.9 s after the whiskers appear (${last && f2(last.struck - last.born)} s)`);
  ok(passes === 2, `it slides through twice (${passes})`);
  ok(path && path.length === 5 && [1, 2, 3].every(i => Math.abs(E.L.AF_SPECIES.angTo(Math.atan2(path[i][1] - path[i - 1][1], path[i][0] - path[i - 1][0]), Math.atan2(path[i + 1][1] - path[i][1], path[i + 1][0] - path[i][0]))) > 1.0), 'the lanes bend at every joint (a zigzag)');
  ok(path && near(hyp(m.x - path[0][0], m.y - path[0][1]), 0, 0.15), 'the second pass brings it back along the same path');
  /* a pet on the path is hit once a pass */
  const E2 = one('reedvolt'), m2 = E2.m; let put = false, r2 = false; E2.after = () => { const a = m2.afAtk; if (a && a.k === 'mark' && !put) { put = true; const p = a.pts[2]; E2.W.place(E2.me, p[0], p[1], E2.H.z); } if (a && a.k === 'rest') r2 = true; if (r2 && !m2.afAtk) return false; };
  E2.attack(2.2, 0, 8); const hs = E2.hurts.filter(h => !h.contact); ok(put && hs.length === 2 && hs.every(h => near(h.d, m2.dmg * 0.9, 1e-6)), `a pet standing on the path is hit once by each pass (${hs.length} hits)`);
  /* the inside corner */
  const E3 = one('reedvolt'), m3 = E3.m; let put3 = false, r3 = false; E3.after = () => { const a = m3.afAtk; if (a && a.k === 'mark' && !put3) { put3 = true; const p0 = a.pts[1], p1 = a.pts[2], p2 = a.pts[3], cx = (p0[0] + p2[0]) / 2, cy = (p0[1] + p2[1]) / 2, dx = cx - p1[0], dy = cy - p1[1], dl = hyp(dx, dy); E3.W.place(E3.me, p1[0] + dx / dl * 0.8, p1[1] + dy / dl * 0.8, E3.H.z); } if (a && a.k === 'rest') r3 = true; if (r3 && !m3.afAtk) return false; };
  E3.attack(2.2, 0, 8); ok(put3 && E3.hurts.filter(h => !h.contact).length === 0, 'a pet in the crook of a bend (0.8 tile inside the corner) is passed twice and not touched'); }

/* ---------- Veilwing: pink hearts trace a landing 1 s, a 2.5 m dive, then 1.4 s folded ---------- */
{ const E = one('veilwing'), m = E.m; let foldAt = null, upAt = null, zFold = null; E.after = () => { const a = m.afAtk; if (a && a.k === 'fold' && foldAt == null) { foldAt = E.g.t; zFold = m.z; } if (foldAt != null && !m.afAtk && upAt == null) { upAt = E.g.t; return false; } };
  const r = E.attack(2.6, 0, 8), z = r.first;
  ok(m.mv === 1, 'Veilwing flies');
  ok(z && z.shape === 'circle' && near(z.r, 1.25, 1e-9) && near(z.life0, 1.0, 1e-9), `its tell is a landing disc of 1.25 tiles (2.5 m) for 1 s (${z && z.r})`);
  ok(z && near(z.struck - z.born, 1.0), `it lands 1 s after the hearts begin (${z && f2(z.struck - z.born)} s)`);
  ok(foldAt != null && upAt != null && near(upAt - foldAt, 1.4, 2 * DT), `then lies folded for 1.4 s (${upAt && f2(upAt - foldAt)} s)`); ok(zFold === 0 && z && hyp(m.x - z.x, m.y - z.y) < 0.4, 'on the ground, where the hearts were');
  ok(E.hurts.length === 1 && near(E.hurts[0].d, m.dmg * 1.2, 1e-6) && E.hurts[0].o.air, 'a pet that stays is hit once (1.2 x); a jump does not clear a dive from above');
  const E2 = one('veilwing'), m2 = E2.m; let moved = false, f2At = null; E2.after = () => { const a = m2.afAtk; if (a && a.k === 'trace' && !moved && E2.g.t - a.t0 > 0.5) { moved = true; E2.W.place(E2.me, E2.me.x + Math.cos(E2.home) * 1.9, E2.me.y + Math.sin(E2.home) * 1.9, E2.H.z); } if (a && a.k === 'fold') { f2At = 1; return false; } };
  E2.attack(2.6, 0, 8); ok(moved && f2At && E2.hurts.length === 0, 'rolled 1.9 tiles away during the tell: it lands on nothing');
  ok(m2.atkCd > 0 && m2.z === 0, 'folded, it can be hit and does not hurt by touch'); }

/* ---------- Cinderquill: the tail flares 0.8 s, then five quills fly 10 m over 60 degrees; the wide outer gaps are safe ---------- */
{ const E = one('cinderquill', { n: 1 }), m = E.m, Q = E.L.AF_SPECIES.LIVE.quills, V = E.L.AF_SPECIES.QUILL; let born = null, far = 0, dull = null, up = null, modes = new Set(), hitAt = null; E.after = () => { modes.add(m.mode); const a = m.afAtk; if (Q.length) { if (born == null) born = E.g.t; far = Math.max(far, Math.min(Q[0].f, Q[0].rays[0].len) + V.from); } if (E.hurts.length && hitAt == null) hitAt = E.g.t; if (a && a.k === 'rest' && dull == null) dull = E.g.t; if (dull != null && !a && up == null) { up = E.g.t; return false; } };
  const r = E.attack(3.2, 0, 8), zs = r.zones, deg = zs.map(z => E.L.AF_SPECIES.angTo(r.zones.reduce((s, q) => s + q.a, 0) / zs.length, z.a) * 180 / Math.PI).sort((a, b) => a - b);
  ok(zs.length === 5 && zs.every(z => z.shape === 'line' && near(z.life0, 0.8, 1e-9)), `Cinderquill: five lanes for 0.8 s (${zs.length}, ${zs[0] && zs[0].life0} s)`);
  ok(near(deg[4] - deg[0], 60, 1e-6), `they span 60 degrees (${f2(deg[4] - deg[0])})`); ok(zs.some(z => near(z.len + V.from, 5, 1e-6)) && zs.every(z => z.len + V.from <= 5 + 1e-6), `and reach 5 tiles = 10 m where nothing is in the way (${zs.map(z => f2(z.len + V.from)).join(', ')})`);
  ok(deg[1] - deg[0] > 20 && deg[4] - deg[3] > 20 && deg[2] - deg[1] < 10 && deg[3] - deg[2] < 10, `the two outer gaps are wide, the inner two shut (${deg.map(d => d.toFixed(0)).join(' ')} degrees)`);
  const st = zs.find(z => z.struck); ok(st && near(st.struck - st.born, 0.8) && born != null && near(born, st.struck, 2 * DT), `the quills leave 0.8 s after the flare begins (${st && f2(st.struck - st.born)} s)`);
  ok(E.hurts.length === 1 && E.hurts[0].src === m && near(E.hurts[0].d, m.dmg * 1.1, 1e-6), `a pet that stands still is struck once by the volley (${E.hurts.length}), with the squirrel as the source`); ok(hitAt - st.struck > 0.12 && hitAt - st.struck < 0.3, `when the quill gets there, ${f2(hitAt - st.struck)} s later at 3.2 tiles`);
  ok(far > 4.5, `they fly to the end of their lanes (${f2(far)} tiles)`); ok(up != null && near(up - dull, 1.0, 2 * DT), `its tail is dull for 1 s after (${up && f2(up - dull)} s)`); ok(modes.has('flare') && modes.has('fire'), 'the model\'s own moments: flare, fire');
  /* the gaps: either of them, from 2.4 tiles out to the end */
  for (const [d, side] of [[2.4, 1], [2.4, -1], [3.4, 1], [4.6, -1]]) { const E2 = one('cinderquill', { n: 1 }), m2 = E2.m; let put = false, rested = false; E2.after = () => { const a = m2.afAtk; if (a && a.k === 'flare' && !put) { put = true; const b = a.a + side * 19 * Math.PI / 180; E2.W.place(E2.me, m2.x + Math.cos(b) * d, m2.y + Math.sin(b) * d, E2.H.z); } if (a && a.k === 'rest') rested = true; if (rested && !a) return false; }; E2.attack(3.2, 0, 8); ok(put && rested && E2.hurts.filter(h => !h.contact).length === 0, `in the ${side > 0 ? 'right' : 'left'} outer gap at ${d} tiles: untouched`); }
  /* what is drawn is what strikes: pets all over the fan */
  { const E3 = one('cinderquill', { n: 1 }), m3 = E3.m; let wrong = 0, n3 = 0, struck = 0; for (let k = 0; k < 40; k++) { let P = null, lanes = null, rested = false; const u = ((k * 0.618) % 1 - 0.5) * 76 * Math.PI / 180, d = 1.2 + (k % 8) * 0.55; E3.after = () => { const a = m3.afAtk; if (a && a.k === 'flare' && !P) { P = [m3.x + Math.cos(a.a + u) * d, m3.y + Math.sin(a.a + u) * d]; E3.W.place(E3.me, P[0], P[1], E3.H.z); lanes = [a.z].concat(a.zs).map(z => ({ x: z.x, y: z.y, a: z.a, len: z.len, w: z.w })); } if (P) { E3.me.x = P[0]; E3.me.y = P[1]; } if (a && a.k === 'rest') rested = true; if (rested && !a) return false; }; E3.attack(3.2, 0, 8); if (!P) continue; n3++;
      const over = e => lanes.some(z => { const dx = P[0] - z.x, dy = P[1] - z.y, al = dx * Math.cos(z.a) + dy * Math.sin(z.a), of = Math.abs(dy * Math.cos(z.a) - dx * Math.sin(z.a)), R = E3.me.r + e; return al > -R && al < z.len + R && of < z.w / 2 + R; }), got = E3.hurts.filter(h => !h.contact).length; if (got) struck++; if (got > 1 || (got && !over(0.03)) || (!got && over(-0.03))) wrong++; }
    ok(n3 >= 30 && struck > 5 && struck < n3 && wrong === 0, `the red is what strikes: ${n3} places over the fan, ${struck} struck, ${wrong} not as drawn`); }
  /* killed with its quills in the air */
  { const E4 = one('cinderquill', { n: 1 }), m4 = E4.m; let shot = false, w = 0; E4.after = () => { if (E4.L.AF_SPECIES.LIVE.quills.length && !shot) { shot = true; E4.killMon ? E4.killMon(m4) : (m4.dead = true); } if (shot && (w += DT) > 0.6) return false; }; E4.attack(3.6, 0, 8); ok(shot && E4.hurts.filter(h => !h.contact).length === 0 && !E4.L.AF_SPECIES.LIVE.quills.length, 'killed as they leave: the quills go out and strike nobody'); } }

/* ---------- floors: nothing is aimed or lands across a floor ---------- */
{ for (const id of ['brinebuck', 'saltstilt', 'lockclaw', 'capback', 'reedvolt', 'veilwing']) { const E = one(id, { n: id === 'lockclaw' ? 0 : 1 }), m = E.m;
    /* the pet 4 m up at the same place (a shelf over it): no tell begins */
    E.petAt(1.4, 0); E.me.afq += 16; E.me.afx = E.me.x; E.me.afy = E.me.y; m.aggro = true; m.cd = 0; let tells = 0; E.run(3, () => { if (E.zones.some(z => z.src === m)) tells++; m.cd = 0; E.me.afx = E.me.x; E.me.afy = E.me.y; });
    ok(tells === 0 && E.hurts.length === 0, `${id}: with the pet 4 m above it, it starts no attack and nothing is hurt`);
    /* the pet leaves for another height while the tell runs: the strike does not land */
    const E2 = one(id, { n: id === 'lockclaw' ? 0 : 1 }), m2 = E2.m; let lifted = false; E2.after = () => { if (m2.afAtk && !lifted) { lifted = true; } if (lifted) { if (E2.me.afq < E2.H.z * 4 + 16) E2.me.afq = E2.H.z * 4 + 16; E2.me.afx = E2.me.x; E2.me.afy = E2.me.y; } };
    E2.attack(id === 'reedvolt' ? 2.2 : id === 'veilwing' ? 2.6 : 1.4, 0, 5); ok(lifted && E2.hurts.length === 0, `${id}: the pet gone 4 m up during the tell is not hit by the strike`); } }

console.log(bad ? `${bad} of ${n} FAILED` : `forest species: ${n} checks passed`);
process.exit(bad ? 1 : 0);
