// (AF-boss) Ancient Forest: the mini-bosses' move runner, in node. usage: node tests/_forest-boss.js
// Every boss that has a file (src/js/30g*.js), every one of its six moves, from the data (AF_DATA.bosses[].moves):
//   seconds      wind-up, active window, recovery as the table says; the cooldown runs from the cast's start
//   aim          locked before impact (0.3 s before the wind-up ends) and never moved afterwards
//   volume       a field of standing victims: who is struck is exactly who stands in the drawn telegraph (sub.sw), neither more nor less
//   power        stats(L).dmg x the move's power, divided across its sub-hits; one resolution a cast, a victim and a sub-hit
//   safe         the stated counter's place is never struck; a low volume is cleared in the air; another floor is never struck
//   stale        a cast retired in its wind-up or its active window strikes nobody afterwards
//   policy       each boss's priority policy as written in the brief; never the same move twice running; the sixth move only
//                under 60% with the first retreat spent; out of range it repositions, with nothing ready it breathes
const { load, field } = require('./_forest-boss-lib');
let fails = 0, n = 0; const ok = (c, s) => { n++; if (!c) { fails++; console.log('FAIL ' + s); } else if (process.env.V) console.log('ok   ' + s); return !!c; };
const L = load(false), B = L.AF_BOSS, D = L.AF_DATA, S = B.S, near = (a, b, e) => Math.abs(a - b) <= (e || 0.011);
const ids = Object.keys(B.DEFS); console.log('bosses with a file: ' + ids.join(', '));

/* ---- the stat template ---- */
ok(B.level(36) === 38 && B.level(199) === 200 && B.level(0) === 3, 'boss level is clamp(L + 2) on the live range 1..200');
{ const s = B.stats(38), r = B.ref(38); ok(near(s.dmg, 0.12 * r.hp, 1e-9) && r.hp === 80 + 12 * 38, `one reference hit is 12% of the reference pet's health at the boss's level (${s.dmg.toFixed(1)} of ${r.hp})`);
  ok(s.hp === Math.round(B.C.HUNT_S * B.C.DPS_K * r.atk) && B.C.HUNT_S >= 60 && B.C.HUNT_S <= 100, `health is ${B.C.HUNT_S} s of a reference pet's damage (${s.hp})`); }

for (const id of ids) {
  const spec = B.of(id), data = spec.data;
  ok(spec.moves.length === 6 && data.moves.length === 6, `${id}: exactly six moves`);
  for (let ix = 0; ix < 6; ix++) {
    const M = data.moves[ix], mv = spec.moves[ix], tag = `${id} ${ix + 1} ${M.name}`, dist = Math.min(mv.range[1] - 0.5, Math.max(mv.range[0] + 0.5, 8));
    /* -- seconds -- */
    { const F = field(L, id, { d: dist }), dt = 1 / 240; const c = F.R.cast(ix, F.tgt); let tAct = -1, tRec = -1, tEnd = -1, tCommit = -1, th = null, moved = false;
      F.run(M.w + M.a + M.r + 1, dt, () => { if (c.committed && tCommit < 0) { tCommit = c.t; th = c.th; } if (c.committed && c.th !== th) moved = true; if (c.ph >= 1 && tAct < 0) tAct = F.t; if (c.ph >= 2 && tRec < 0) tRec = F.t; if (F.R.c !== c && tEnd < 0) tEnd = F.t;
        if (c.committed && F.t > M.w - 0.1 && F.tgt.x < 50) { F.tgt.x += 60; F.tgt.y += 60; } }, false);
      ok(near(tAct, M.w + dt, 2 * dt), `${tag}: wind-up ${M.w} s (measured ${(tAct - dt).toFixed(3)})`);
      ok(near(tRec - tAct, M.a, 2 * dt), `${tag}: active ${M.a} s (measured ${(tRec - tAct).toFixed(3)})`);
      ok(near(tEnd - tRec, M.r, 2 * dt), `${tag}: recovery ${M.r} s (measured ${(tEnd - tRec).toFixed(3)})`);
      ok(tCommit > 0 && tCommit <= M.w - 0.3 + 2 * dt && tCommit < M.w && !moved, `${tag}: the aim locks ${(M.w - tCommit).toFixed(2)} s before impact and stays (the target left afterwards)`);
      ok(near(F.R.cd[ix], M.cd, 1e-9), `${tag}: cooldown ${M.cd} s from the cast's start`);
      const f = { d: dist, brg: 0, late: true, last: -1 }; if (mv.ok) f.brg = 3;
      F.R.last = -1; ok(!F.R.legal(ix, f, F.tgt, M.cd - 0.05) && F.R.legal(ix, f, F.tgt, M.cd + 0.001), `${tag}: not legal again until ${M.cd} s after its start`);
      ok(!F.R.legal(ix, Object.assign({}, f, { d: mv.range[1] + 0.5 }), F.tgt, 99) && (mv.range[0] <= 0 || !F.R.legal(ix, Object.assign({}, f, { d: mv.range[0] - 0.5 }), F.tgt, 99)), `${tag}: only in range ${mv.range[0]}-${mv.range[1]} m`); }
    /* -- the volume against the telegraph, the power, one blow a sub-hit -- */
    { const F = field(L, id, { d: dist, dmg: 100 }); const c = F.R.cast(ix, F.tgt), step = 1.0, pts = [];
      for (let y = -22; y <= 22; y += step) for (let x = -22; x <= 22; x += step) pts.push(F.vic('v' + pts.length, x + 0.13, y + 0.07));
      F.run(M.w - 0.31, 1 / 240, null, false); const subs0 = c.subs.map(s => ({ g: s.g, sw: s.sw, gap: !!s.gapMoves, ground: !!s.ground }));
      F.run(0.31 + M.a + 0.05, 1 / 240, null, false);
      const groups = Array.from(new Set(subs0.map(s => s.g))).sort(), ng = groups.length; let outside = 0, missed = 0, inside = 0, dup = 0, hitN = 0;
      const seen = new Set(); for (const h of F.log) { const k = h.key + ':' + h.g; if (seen.has(k)) dup++; seen.add(k); }
      for (const gk of groups) { const sws = subs0.filter(s => s.g === gk), gap = sws.some(s => s.gap); let gin = 0, gmiss = 0;
        for (const v of pts) { const hit = seen.has(v.key + ':' + gk), inS = sws.some(s => B.inAny(s.sw, v.x, v.y, v.r - 0.12)), outS = !sws.some(s => B.inAny(s.sw, v.x, v.y, v.r + 0.12)); if (hit) hitN++; if (hit && outS) outside++; if (inS) { gin++; if (!hit) gmiss++; } }
        inside += gin; if (gap) ok(gmiss > 0 && gmiss < gin * 0.3, `${tag}: the moving gap spares some of the ring (${gmiss} of ${gin} standing victims)`); else missed += gmiss; }
      ok(hitN > 0 && outside === 0, `${tag}: nobody outside the drawn telegraph is struck (${hitN} struck, ${outside} outside)`);
      ok(missed === 0, `${tag}: everybody standing in the drawn telegraph is struck (${inside} inside, ${missed} spared)`);
      ok(dup === 0, `${tag}: one blow a cast, a victim and a sub-hit`);
      ok(ng === c.ng && F.log.every(h => near(h.dmg, 100 * M.p / ng, 1e-9)), `${tag}: power ${M.p} over ${ng} sub-hit${ng > 1 ? 's' : ''}: ${(100 * M.p / ng).toFixed(1)} each`);
      const sum = {}; for (const h of F.log) sum[h.key] = (sum[h.key] || 0) + h.dmg; ok(Object.values(sum).every(v => v <= 100 * M.p + 1e-6), `${tag}: no victim takes more than the move's whole power`); }
    /* -- the counter's place; the air; another floor; a retired cast -- */
    { const F = field(L, id, { d: dist }); const c = F.R.cast(ix, F.tgt); F.run(M.w - 0.31, 1 / 240, null, false);
      const spots = mv.safe(c), sv = spots.map((p, i) => { const w = F.at(c, p[0], p[1]); return F.vic('safe' + i, w[0] / S, w[1] / S); });
      F.run(0.31 + M.a + 0.05, 1 / 240); ok(spots.length > 0 && !F.log.some(h => /^safe/.test(h.key)), `${tag}: the counter's place is safe (${spots.map(p => p[2]).join('; ')})`); void sv; }
    { const F = field(L, id, { d: dist }); const c = F.R.cast(ix, F.tgt); for (let y = -20; y <= 20; y += 2) for (let x = -20; x <= 20; x += 2) F.vic('a' + x + '_' + y, x + 0.1, y + 0.1, { air: true });
      F.run(M.w + M.a + 0.05, 1 / 120); const low = c.subs.filter(s => s.ground).map(s => s.g), bad = F.log.filter(h => h.ok && low.includes(h.g) && !c.subs.some(s => s.g === h.g && !s.ground));
      ok(bad.length === 0 && (low.length === 0 || F.log.some(h => !h.ok)), `${tag}: ${low.length ? 'a hop clears its low volume' : 'no low volume (a hop does not clear it)'}`); }
    { const F = field(L, id, { d: dist }); F.floorOk = () => false; F.R.cast(ix, F.tgt); for (let y = -20; y <= 20; y += 2) for (let x = -20; x <= 20; x += 2) F.vic('f' + x + '_' + y, x, y);
      F.run(M.w + M.a + 0.05, 1 / 120); ok(F.log.length === 0, `${tag}: nobody on another floor is struck`); }
    for (const when of [M.w * 0.5, M.w + Math.min(0.1, M.a * 0.2)]) { const F = field(L, id, { d: dist }); F.R.cast(ix, F.tgt); for (let y = -20; y <= 20; y += 2) for (let x = -20; x <= 20; x += 2) F.vic('r' + x + '_' + y, x, y);
      F.run(when, 1 / 120); const before = F.log.length; F.R.retire(); F.run(M.a + M.r + 1, 1 / 120, null, true); ok(F.R.c === null && F.log.length === before, `${tag}: retired at ${when.toFixed(2)} s, it strikes nobody afterwards`); }
  }
  /* ---- the policy ---- */
  { const F = field(L, id, { d: 8 }); const seq = []; let lateSeen = -1, t60 = 40; F.env.fx = (k, c) => { if (k === 'tell') seq.push([c.ix, F.t]); };
    F.run(150, 1 / 60, FF => { FF.late = FF.t > t60; const a = FF.t * 0.5; const r = (7 + 5 * Math.sin(FF.t * 0.21)) * S; FF.tgt.x = FF.b.x + Math.cos(a) * r; FF.tgt.y = FF.b.y + Math.sin(a) * r; });
    let rep = 0; for (let i = 1; i < seq.length; i++) if (seq[i][0] === seq[i - 1][0]) rep++;
    const first6 = seq.find(s => s[0] === 5), used = new Set(seq.map(s => s[0]));
    ok(seq.length > 15 && rep === 0, `${id}: never the same move twice running (${seq.length} casts in 150 s)`);
    ok(first6 && first6[1] > t60 && !seq.some(s => s[0] === 5 && s[1] <= t60), `${id}: the sixth move only once it is late (first at ${first6 ? first6[1].toFixed(1) : '-'} s, late from ${t60} s)`);
    ok(used.size >= 5, `${id}: the fight uses its moves (${Array.from(used).sort().map(i => i + 1).join(' ')})`);
    let cdBad = 0; const lastAt = {}; for (const s of seq) { if (lastAt[s[0]] != null && s[1] - lastAt[s[0]] < data.moves[s[0]].cd - 0.02) cdBad++; lastAt[s[0]] = s[1]; } ok(cdBad === 0, `${id}: no move comes back inside its cooldown`); }
  { const F = field(L, id, { d: 60 }); F.run(1, 1 / 60); ok(F.R.c === null && F.R.intent === 'approach' && F.b.x > 0.5, `${id}: out of range it repositions (it walked ${(F.b.x / S).toFixed(1)} m towards the pet)`);
    const F2 = field(L, id, { d: 6 }); F2.R.cd.fill(1e9); F2.run(1, 1 / 60); ok(F2.R.c === null && F2.R.intent === 'breathe', `${id}: with nothing off cooldown it breathes`);
    const F3 = field(L, id, { d: 6, reach: () => false }); F3.run(2, 1 / 60); ok(F3.R.c === null, `${id}: it casts nothing at a target it cannot reach on its own floor`);
    const F4 = field(L, id, { d: 6 }); F4.R.cast(0, F4.tgt); F4.run(0.3, 1 / 60); F4.R.stagger(0.6); ok(F4.R.c === null, `${id}: a stagger in the wind-up loses the cast`); F4.run(0.5, 1 / 60); ok(F4.R.c === null && F4.R.intent === 'stun', `${id}: and nothing new while it is staggered`); }
}

/* ---- each boss's policy, as the brief words it ---- */
const pick = (id, f, o) => { const F = field(L, id, { d: f.d }); Object.assign(F.R, o || {}); const base = { d: 8, brg: 0, open: false, miss: false, contact: false, far: false, near: true, flanked: false, circling: false, still: false, last: F.R.last, late: false }; return F.R.choose(Object.assign(base, f), F.tgt, 100); };
if (B.DEFS.thornwake) {
  ok(pick('thornwake', { open: true, d: 9, far: true }) === 0, 'Thornwake: opens with 1 Furrow');
  ok(pick('thornwake', { miss: true, d: 6 }, { last: 0 }) === 2, 'Thornwake: on a miss, 3 Hindquake');
  ok(pick('thornwake', { contact: true, d: 3 }, { last: 0 }) === 1, 'Thornwake: on contact, 2 Tusk mill');
  ok(pick('thornwake', { far: true, near: false, d: 12 }, { last: 1 }) === 3, 'Thornwake: 4 Stone orchard against a distant pet');
  ok(pick('thornwake', { circling: true, d: 6 }, { last: 0 }) === 4, 'Thornwake: 5 Yoke against circling');
  ok(pick('thornwake', { late: true, d: 8 }, { last: 3 }) === 5, 'Thornwake: below 60%, 6 Fault crown after 4');
  ok(pick('thornwake', { late: false, d: 8, far: false }, { last: 3 }) !== 5, 'Thornwake: no Fault crown before it is late');
  { const F = field(L, 'thornwake', { d: 9, wallAt: 8 }); const c = F.R.cast(0, F.tgt), M = c.M; let tRec = -1, tEnd = -1; F.run(8, 1 / 240, () => { if (c.ph >= 2 && tRec < 0) tRec = F.t; if (F.R.c !== c && tEnd < 0) tEnd = F.t; });
    ok(c.walled && near(F.b.x / S, 8, 0.05), `Furrow: a buttress 8 m along stops the rush there (${(F.b.x / S).toFixed(2)} m)`); ok(near(tEnd - tRec, M.r + 1.2, 0.02), `Furrow: the wall adds 1.2 s of stun to its recovery (${(tEnd - tRec).toFixed(2)} s)`);
    const G = field(L, 'thornwake', { d: 9 }); G.R.cast(0, G.tgt); G.run(D.bosses[0].moves[0].w + 0.8 + 0.02, 1 / 240); ok(near(G.b.x / S, 16, 0.1), `Furrow: the rush is 16 m in its 0.8 s (${(G.b.x / S).toFixed(2)} m)`); }
  { /* Fault crown's counter: an even wedge through the first pulse, then into the ash */
    const F = field(L, 'thornwake', { d: 6, late: true }); const c = F.R.cast(5, F.tgt), M = c.M, v = F.vic('walker', 0, 0), st = F.vic('stander', 6, 0); let moved = false;
    F.run(M.w + M.a, 1 / 240, () => { const ta = c.t - M.w, p = ta < 0.62 ? F.at(c, 6 * Math.cos(Math.PI / 3), 6 * Math.sin(Math.PI / 3)) : F.at(c, 6, 0); v.x = p[0]; v.y = p[1]; if (ta >= 0.62) moved = true; });
    ok(moved && !F.log.some(h => h.key === 'walker') && F.log.filter(h => h.key === 'stander').length === 1, 'Fault crown: start on an even wedge, cross into the ash: untouched (a pet that stands on an odd wedge is struck once)'); }
}
if (B.DEFS.nacrecoil) {
  ok(pick('nacrecoil', { open: true, d: 8 }) === 3, 'Nacrecoil: opens with 4 Floodplain');
  ok(pick('nacrecoil', { d: 6 }, { last: 3 }) === 0, 'Nacrecoil: then 1 River bite');
  ok(pick('nacrecoil', { flanked: true, brg: 2, d: 6 }, { last: 0 }) === 1, 'Nacrecoil: 2 Sluice when flanked');
  ok(pick('nacrecoil', { far: true, near: false, d: 11 }, { last: 0 }) === 2, 'Nacrecoil: 3 Pearl volley at range');
  ok(pick('nacrecoil', { still: true, d: 7 }, { last: 0 }) === 4, 'Nacrecoil: 5 Undertow against a stationary pet');
  ok(pick('nacrecoil', { open: true, late: true, d: 8 }, { opens: 0 }) === 5 && pick('nacrecoil', { open: true, late: true, d: 8 }, { opens: 1 }) === 3, 'Nacrecoil: below 60%, 6 Moon basin and 4 Floodplain by turns as openers');
  { /* Undertow: the pull, then the breach */
    const F = field(L, 'nacrecoil', { d: 7 }); const c = F.R.cast(4, F.tgt), M = c.M, drift = F.vic('drift', 12, 0, { free: true }), out = F.vic('runner', 7, 0, { free: true }); let d0 = null;
    F.run(M.w + M.a + 0.05, 1 / 240, () => { if (c.committed && d0 == null) d0 = Math.hypot(drift.x - c.px(c.wx, c.wy), drift.y - c.py(c.wx, c.wy)); const ta = c.t - M.w; if (ta > 1.05 && ta < 1.4) out.x += 4.3 * 2.2 / 240; });
    const d1 = Math.hypot(drift.x - c.px(c.wx, c.wy), drift.y - c.py(c.wx, c.wy)); ok(d0 > 2 && d1 < 0.8 && F.log.some(h => h.key === 'drift' && near(h.ta, 1.4, 0.02)), `Undertow: a pet that lets the whirl take it is drawn ${((d0 - d1) / S).toFixed(1)} m in and breached at 1.4 s`);
    ok(!F.log.some(h => h.key === 'runner'), 'Undertow: a dodge out as the pull ends clears the 3 m breach'); }
  { /* Moon basin: out through the gap */
    const F = field(L, 'nacrecoil', { d: 6, late: true }); const c = F.R.cast(5, F.tgt), M = c.M, v = F.vic('gap', 6, 0), w = F.vic('wait', 6, 0.5);
    F.run(M.w + M.a + 0.05, 1 / 240, () => { if (!c.committed) return; const ta = Math.max(0, c.t - M.w), u = Math.min(1, ta / 2), ga = c.g0 - c.side * 1.2 * u, r = ta < 0.9 ? 6 : 6 + (ta - 0.9) * 9, p = F.at(c, r * Math.cos(ga), r * Math.sin(ga)); v.x = p[0]; v.y = p[1]; });
    ok(!F.log.some(h => h.key === 'gap'), 'Moon basin: a pet that keeps to the moving gap and crosses outward is untouched'); ok(F.log.filter(h => h.key === 'wait').length >= 1, 'Moon basin: a pet that waits inside is struck by the closing ring'); }
}
console.log(`${n - fails}/${n} checks passed`);
process.exit(fails ? 1 : 0);
