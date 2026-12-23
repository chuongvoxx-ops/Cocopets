// (AF-trav, W2) Ancient Forest: jump courses, Traverse devices and traps, in node: the module itself (30e, 30e2) on the baked ground,
// moved by the world module's own mover with the engine's hop arithmetic (tools/forest/trav-sim.js).   usage: node tests/_forest-trav.js
const fs = require('fs'), path = require('path');
const SIM = require('../tools/forest/trav-sim.js'), { courseData, runCourse, runCatch, ROOT } = require('./_forest-trav-lib.js');
let n = 0, fails = 0; const ok = (c, s) => { n++; if (!c) { fails++; console.log('FAIL ' + s); } return !!c; }, say = s => console.log('  ' + s);
const DATA = courseData(), SLICE = Array.from(new Set(DATA.courses.map(c => c.d))), REACH = JSON.parse(fs.readFileSync(path.join(ROOT, 'tools/forest/reach.json'), 'utf8'));
const env = S => ({ me: S.me, place: S.place, frame: S.frame, jump: S.jump, falls: () => S.world.stats.falls, zq: () => S.me.afq, fall: () => S.world._dbg.startFall() });

/* ============ courses ============ */
{ const S = SIM.open({ r: 0.35 }), W = S.world, AF = S.AF;
  ok(DATA.courses.length === SLICE.length * 3, `three courses a district (${DATA.courses.length})`);
  const flat = REACH.single.find(r => r.dz === 0), share = {};
  for (const c of DATA.courses) { const src = AF.courses()[c.ix], T = `${c.id} ${c.ab}`;
    ok(src.id === c.id && src.land.length === c.st.length, `${T}: the survey's landings`);
    const g = c.kind === 'air' ? null : REACH.gully.find(q => q.dz === 0 && q.depth === c.depth), sh = 1 / (g ? g.reliable : flat.reliable); share[c.gap] = sh;
    ok(Math.abs(sh - c.gap) <= 0.025 || (c.kind === 'air' && Math.abs(sh - c.gap) <= 0.045) /* (AF-int: a one-tile gap is the narrowest there is; for the pet's true size, measured in play, it is 50%, not 52%) */, `${T}: its gap is ${(sh * 100).toFixed(0)}% of the tested reliable distance (target ${c.gap * 100}%)`);
    c.st.forEach((s, i) => { const l = src.land[i], z = W.h(l[0], l[1]); ok(Math.abs(z - l[2]) <= 0.26, `${T}: landing ${i + 1} at its surveyed height (${z} of ${l[2]})`); ok(W.canStand(l[0], l[1], 0, 0.35), `${T}: the pet stands at landing ${i + 1}`);
      /* at least three pet diameters deep along the course (the largest pet: 0.70 tiles) */
      const p = c.st[Math.max(0, i - 1)], q = c.st[Math.min(c.st.length - 1, i + 1)], dd = Math.hypot(q[0] - p[0], q[1] - p[1]), ux = (q[0] - p[0]) / dd, uy = (q[1] - p[1]) / dd; let len = 0; for (const sg of [1, -1]) for (let a = 0.1; a < 4; a += 0.1) { const x = l[0] + ux * sg * a, y = l[1] + uy * sg * a, h = W.h(x, y); if (h == null || Math.abs(h - z) > 0.8 * a + 0.75) break; len += 0.1; }
      ok(len >= 2.1, `${T}: landing ${i + 1} is ${len.toFixed(1)} tiles deep (three pet diameters: 2.1)`); });
    c.hops.forEach((h, i) => { if (h.ground) return; const at = (t, cc) => (h.ax ? [cc + 0.5, t + 0.5] : [t + 0.5, cc + 0.5]);
      for (let cc = h.c0; cc <= h.c1; cc++) { const a = W.h(...at(h.t - 1, cc)), b = W.h(...at(h.t + 1, cc)), m = W.h(...at(h.t, cc)); ok(a === b && a * 4 === h.zl, `${T} hop ${i + 1}: level lips`); ok(c.kind === 'air' ? m == null : m === a - c.depth, `${T} hop ${i + 1}: the trench under the lane (${m})`); }
      ok(h.zl - h.step[2] <= 6 && h.step[2] - h.pocket[2] <= 4, `${T} hop ${i + 1}: the way up from the catch is a walked step and a rise of at most 1.5 m`); }); }
  say(`gap shares of the tested reliable distance: ${Object.keys(share).map(k => `${k * 100}% -> ${(share[k] * 100).toFixed(0)}%`).join(', ')}`); }
{ let runs = 0, bad = 0, caught = 0, cbad = 0; const secs = [];
  for (const r of [0.27, 0.3, 0.35]) { const S = SIM.open({ r }), E = env(S);
    for (const c of DATA.courses) { const A = S.AF.pad(c.d, c.ab[0]), B = S.AF.pad(c.d, c.ab[1]);
      for (const rev of [false, true]) for (const lead of [0.5, 0.3, 0.08]) for (const off of [0, -1.1, 1.1]) { const o = runCourse(E, c, A, B, { rev, lead, off }); runs++; if (!o.ok) { bad++; console.log('FAIL', c.id, c.ab, r, rev, lead, off, o.log.join('; ')); } else if (r === 0.3 && lead === 0.5 && !off && !rev) secs.push(`${c.id} ${(o.frames / 60).toFixed(0)}s`); }
      c.hops.forEach((h, i) => { if (h.ground) return; for (const rev of [false, true]) for (const up of [1, -1]) { const o = runCatch(E, c, { hop: i, rev, up }); caught++; if (!o.ok) { cbad++; if (cbad < 12) console.log('FAIL catch', c.id, c.ab, 'hop', i + 1, 'r', r, 'rev', rev, 'up', up, o.log.join('; ')); } } }); } }
  ok(bad === 0, `every course crossed both ways (${runs} traversals: three pet sizes, Jump half a tile early / a third / at the last moment, the lane's middle and a tile to each side)`);
  ok(cbad === 0, `every trench catches a hop that falls short, and the pet climbs out to either side (${caught} catches, ${cbad} failed)`);
  say(`${runs} traversals, ${caught} catches; one way: ${secs.join(', ')}`); }

/* the same courses with the module in play: a press up to nine tenths of a tile early is kept until the lip (forgiving buffered input) */
{ const S = SIM.open({ r: 0.35, trav: true }), { trav, me } = S, ev = [], E = Object.assign(env(S), { waiting: () => !!trav._dbg.buf, jump: () => { if (trav._dbg.buf) return true; S.press(); return !!me.jump || !!trav._dbg.buf; } }); let bad = 0, runs = 0;
  S.AF.on('af:jump:land', e => ev.push('L' + e.course)); S.AF.on('af:course:done', e => ev.push('D' + e.course + (e.dir > 0 ? '+' : '-')));
  for (const c of DATA.courses) for (const rev of [false, true]) for (const lead of [0.85, 0.5, 0.08]) { ev.length = 0; const o = runCourse(E, c, S.AF.pad(c.d, c.ab[0]), S.AF.pad(c.d, c.ab[1]), { rev, lead }), k = c.hops.filter(h => !h.ground).length; runs++;
    if (!o.ok || ev.filter(q => q === 'L' + c.ix).length !== k || !ev.includes('D' + c.ix + (rev ? '-' : '+'))) { bad++; console.log('FAIL', c.id, rev, lead, o.log.join(), ev.join(' ')); } }
  ok(bad === 0 && trav.stats.buffered > 20, `the courses with buffered presses, their events (${runs} runs, ${trav.stats.buffered} presses kept until the lip)`); say(`${runs} runs with the module: ${trav.stats.buffered} presses kept until the lip, every hop and course reported`); }

/* ============ devices ============ */
{ const S = SIM.open({ trav: true }), { trav, world: W, AF, me, JUMP } = S, AT = S.ctx.AF_TRAV, all = AF.devices(), ends = [], ev = [];
  for (const e of ['launch', 'land', 'back']) AF.on('af:device:' + e, p => ev.push([e, p]));
  const lands = [].concat(...AF.courses().map(c => c.land)); let minSeam = 99, minClear = 99; const low = [];
  for (const d of all) { const D = trav.device(d.ix), cl = AT.clearance(d, W); if (SLICE.includes(d.d)) minClear = Math.min(minClear, cl.least); if (cl.least < AT.CLEAR_M) low.push(`${d.id} ${cl.least.toFixed(1)} m`);
    if (SLICE.includes(d.d)) ok(cl.least >= AT.CLEAR_M, `${d.id} ${d.name}: the arc clears every surface under it by ${cl.least.toFixed(1)} m (two collider heights: ${AT.CLEAR_M})`);
    D.ends.forEach((e, i) => { const pd = AF.pad(d.d, e.pad), o = D.ends[1 - i], T = `${d.id} ${d.name} at ${e.pad}`; ends.push([D, i, d.d]);
      const seam = Math.min(...AF.sites().map(s => Math.hypot(s.x - e.x, s.y - e.y))); minSeam = Math.min(minSeam, seam); ok(seam >= 2, `${T}: ${(seam * 2).toFixed(1)} m from the nearest seam (4 m)`);
      ok((o.x - pd.x) * (e.x - pd.x) + (o.y - pd.y) * (e.y - pd.y) > 0, `${T}: on the edge facing its destination`);
      ok(W.canStand(e.lx, e.ly, e.fl, 0.36) && Math.hypot(e.lx - e.x, e.ly - e.y) < 2.6, `${T}: an arrival is set down on clear ground beside it`); }); }
  say(`36 devices: nearest seam ${(minSeam * 2).toFixed(1)} m; the slice's lowest arc ${minClear.toFixed(1)} m; arcs under ${AT.CLEAR_M} m anywhere: ${low.join(', ') || 'none'}`);
  const idle = k => { for (let i = 0; i < k; i++) S.frame(0, 0); }, away = (D, i) => { const e = D.ends[i]; me.ax = me.ay = 0; S.trav._dbg; S.place(e.x, e.y, e.z); }; let flown = 0;
  for (const [D, i, d] of ends) { if (!SLICE.includes(d)) continue; const e = D.ends[i], o = D.ends[1 - i], T = `${D.id} ${D.name} ${e.pad}>${o.pad}`;
    /* comes from outside, touching does nothing */
    S.hold(false); S.place(e.lx - e.ux * 1.4, e.ly - e.uy * 1.4, e.z); JUMP.reset(); idle(30); ev.length = 0;
    S.walkTo(e.x - e.ux * 0.3, e.y - e.uy * 0.3, 200); idle(40); const f = trav.focus();
    ok(f && f.device === D.ix && f.end === i && f.ready && !trav.flight() && !me.ride, `${T}: in focus, and touching it does nothing`); ok(JUMP.look() && JUMP.look().kind === 'traverse', `${T}: Jump says Traverse`);
    const from = [me.x, me.y]; ok(S.press() === true && trav.flight() && trav.flight().device === D.ix, `${T}: a fresh press boards it`);
    let maxZ = 0, k = 0, press = 0, dir = true, px = me.x, py = me.y, jumpy = 0; S.hold(true); while (trav.flight() && k++ < 600) { if (k % 7 === 0 && S.press()) press++; S.frame(1, 0); maxZ = Math.max(maxZ, me.z); jumpy = Math.max(jumpy, Math.hypot(me.x - px, me.y - py)); px = me.x; py = me.y; }
    const len = Math.hypot(o.x - e.x, o.y - e.y);
    ok(Math.hypot(me.x - o.lx, me.y - o.ly) < 0.1 && Math.abs(W.zOf(me) - o.z) <= 0.75 && !me.ride && me.z === 0, `${T}: set down on ${o.pad}'s pad at ${o.z} m`); ok(press === 0 && trav.stats.refused === 0, `${T}: no press in flight does anything`);
    ok(Math.abs(k / 60 - (D.T + AT.WIND)) < 0.06 && jumpy < len / 60 * 1.6, `${T}: carried, not warped: ${(k / 60).toFixed(2)} s, at most ${jumpy.toFixed(2)} tiles a frame`);
    ok(ev.length === 2 && ev[0][0] === 'launch' && ev[0][1].end === i && ev[1][0] === 'land' && ev[1][1].end === 1 - i, `${T}: launched once, landed once`); flown++;
    /* no chain: with Jump held, then let go but still beside it, the far end stays shut; after stepping away and back it opens */
    idle(20); ok(S.press() === false && !trav.flight(), `${T}: the far end does not take a held press`); S.hold(false); idle(20); ok(!trav.focus() || trav.focus().locked, `${T}: nor a new press before the pet has stepped away`); ok(S.press() === false && !trav.flight(), `${T}: (pressed: refused)`);
    S.place(o.x - o.ux * 2.4, o.y - o.uy * 2.4, o.z); idle(30); S.place(o.x - o.ux * 0.4, o.y - o.uy * 0.4, o.z); idle(20); ok(trav.focus() && trav.focus().ready && !trav.focus().locked, `${T}: after a departure it is armed again`); }
  say(`${flown} device ends flown`);
  /* refusals and the safe return */
  const D = trav.device(0), e = D.ends[0]; S.place(e.x - e.ux * 2.4, e.y - e.uy * 2.4, e.z); idle(30); S.place(e.x, e.y, e.z); idle(20);
  for (const [k, v] of [['dodge', { t: 0, dur: 9 }], ['dash', { t: 1 }], ['leap', { t: 1 }], ['petAlt', {}], ['ank', {}], ['beam', {}], ['push', { t: 1, vx: 0, vy: 0 }], ['castT', 1]]) { const was = me[k]; me[k] = v; const r = trav._dbg.canBoard(trav._dbg.ENDS[0]); me[k] = was; ok(!r, `a pet in ${k} cannot board`); }
  S.X.vehOn = () => true; ok(!trav._dbg.canBoard(trav._dbg.ENDS[0]), 'a mounted pet cannot board'); S.X.vehOn = () => false; ok(trav._dbg.canBoard(trav._dbg.ENDS[0]), 'and on foot it can');
  S.place(e.x - e.ux * 1.5, e.y - e.uy * 1.5, e.z); idle(3); ok(!trav.focus(), 'no focus beyond 2.5 m (at 3 m)'); S.place(e.x, e.y, e.z); idle(3); me.afq += 8; ok(trav._dbg.inFocus(trav._dbg.ENDS[0]) < 0, 'nor from another level'); me.afq -= 8;
  const p0 = [me.x, me.y]; S.press(); idle(60); ok(trav.flight() && trav.flight().phase === 'fly', 'in the air'); ok(trav.interrupt() && Math.hypot(me.x - p0[0], me.y - p0[1]) < 0.01 && !me.ride && me.z === 0 && W.zOf(me) === e.z, 'an interrupted flight sets the pet back where it boarded'); }

/* ============ traps ============ */
{ const S = SIM.open({ trav: true }), { trav, world: W, AF, me, X, g } = S, K = S.ctx.AF_TRAV.TRAPS, TT = AF.D.trapTypes, TR = trav._traps.TR, ev = [], idle = k => { for (let i = 0; i < k; i++) S.frame(0, 0); };
  for (const e of ['warn', 'fire', 'hit', 'cut', 'delay']) AF.on('af:trap:' + e, p => ev.push([e, p, g.t]));
  ok(TR.length === SLICE.length * 6, `six traps a district (${TR.length})`);
  const spec = { T: ['Tide jet', 1.1, 0.5, 7], R: ['Falling shale', 1.3, 0.4, 9], B: ['Briar whip', 0.85, 0.35, 6], S: ['Spore sac', 1, 2.5, 10], V: ['Root snare', 0.9, 0.65, 7], E: ['Charged pool', 1.25, 0.8, 9] };
  const kinds = { 1: 'TTRRBB', 4: 'SSVVEE', 5: 'EETTSS' }, lands = [].concat(...AF.courses().map(c => c.land)), gates = W.gates(); let least = [99, 99, 99, 99];
  const loc = (t, al, ac) => [t.x + t.ux * al - t.uy * ac, t.y + t.uy * al + t.ux * ac];   /* (ac: across the lane; the dry side is +dry) */
  const stand = (t, al, ac) => { const p = loc(t, al, ac); S.place(p[0], p[1], t.zq / 4); me.inv = 0; me.hp = 200; me.dodge = null; trav.slow(); }, far = () => { S.place(306.5, 674.5, 0); idle(13); };
  const arm = t => { far(); t.state = 'idle'; t.t = 0; t.hold = 0; if (t.P) { t.P.broken = false; t.P.hp = 1; } ev.length = 0; X.hits.length = 0; };
  for (const d of SLICE) if (kinds[d]) ok(TR.filter(t => t.d === d).map(t => t.type).join('') === kinds[d], `district ${d}: the brief's traps, in its order`);
  for (const t of TR) { const s = spec[t.type], src = AF.traps()[t.ix], T = `${t.id} ${t.on} ${s[0]}`;
    ok(TT[t.type].name === s[0] && t.tell === s[1] && t.live === s[2] && t.reset === s[3], `${T}: ${s[1]} / ${s[2]} / ${s[3]} s`);
    ok(Math.hypot(src.x - t.x, src.y - t.y) < 1.3, `${T}: at the trail midpoint (its middle ${(Math.hypot(src.x - t.x, src.y - t.y) * 2).toFixed(1)} m to one side of it)`);
    /* clearances of the TRIGGER, not only of the trap */
    const m = [Math.min(...lands.map(l => Math.hypot(l[0] - t.x, l[1] - t.y))) - t.trig, Math.min(...AF.sites().map(l => Math.hypot(l.x - t.x, l.y - t.y))) - t.trig, Math.min(...gates.map(l => Math.hypot(l.x - t.x, l.y - t.y))) - t.trig];
    m.forEach((v, i) => { least[i] = Math.min(least[i], v); ok(v >= 3, `${T}: its trigger is ${(v * 2).toFixed(1)} m from the nearest ${['landing', 'seam', 'gate'][i]} (6 m)`); });
    /* 3 m of dry walkable ground beside it, along its whole length and two tiles to each end */
    { let w = 99; for (let al = -1.25; al <= 1.25; al += 0.25) { let in0 = null, c = 0; for (let ac = -3; ac <= 5; ac += 0.05) { const p = loc(t, al, ac * t.dry), h = W.h(p[0], p[1]); const walk = h != null && Math.abs(h * 4 - t.zq) <= 6, wet = K.covers(t, p[0], p[1], 0, null); if (wet) { c = 0; in0 = 1; } else if (in0 !== null || ac > 0.3) { if (walk) c += 0.05; else break; } } if (in0 !== null || al === 0) w = Math.min(w, c); } least[3] = Math.min(least[3], w); ok(w >= 1.45, `${T}: ${(w * 2).toFixed(1)} m of dry ground beside it (3 m)`); }
    /* the cycle, to the frame: standing on the dry side it is never hit */
    arm(t); const dryAc = t.dry * ({ T: 0.75, S: 0.75, V: 0.5, E: 1, R: 0.8, B: 1.25 }[t.type] + 0.62); stand(t, 0, 0); for (let i = 0; i < 15 && t.state === 'idle'; i++) S.frame(0, 0); ok(t.state === 'warn', `${T}: warns as the pet comes into it`); const t0 = g.t - t.t; stand(t, 0, dryAc); const pD = loc(t, 0, dryAc); ok(W.canStand(pD[0], pD[1], 0, 0.3), `${T}: the pet stands on its dry side`);
    const was = [t.state], when = [t0]; for (let i = 0; i < Math.round((t.tell + t.live + t.reset) * 60) + 5; i++) { S.frame(0, 0); if (t.state !== was[was.length - 1]) { was.push(t.state); when.push(g.t); } }
    ok(was.slice(0, 4).join() === 'warn,live,reset,idle' && Math.abs(when[1] - when[0] - t.tell) < 0.018 && Math.abs(when[2] - when[0] - t.tell - t.live) < 0.018 && Math.abs(when[3] - when[0] - t.tell - t.live - t.reset) < 0.018, `${T}: ${was.join()} at ${when.map(q => (q - when[0]).toFixed(2)).join(' ')}`);
    ok(X.hits.length === 0, `${T}: nothing touches a pet on the dry side`);
    /* a pet that stays in it is hit once a trigger, for 6..9 % after mitigation; never from another level */
    const spot = { T: [0, 0], S: [0, 0], V: [0, 0], E: [0.3, 0.6], R: [-0.8, -0.3], B: [0, 0] }[t.type];
    arm(t); stand(t, spot[0], spot[1]); let grips = 0; for (let i = 0; i < (t.tell + t.live) * 60 + 8; i++) { S.frame(0, 0); me.inv = 0; if (X.mods.afsnare === 0) grips++; } ok(X.hits.length === 1, `${T}: one hit a trigger (${X.hits.length}), invulnerability taken away`);
    { const k = (X.hits[0] || 0) / 200; ok(k * (1 - 0.3) >= 0.06 && k <= 0.09, `${T}: ${(k * 100).toFixed(1)}% of the reference health, ${(k * 70).toFixed(1)}% behind 30% defence`); }
    if (t.type === 'V') { ok(Math.abs(grips / 60 - 0.45) < 0.04, `${T}: it grips ${(grips / 60).toFixed(2)} s`); }
    arm(t); stand(t, spot[0], spot[1]); idle(5); me.afq += 14; for (let i = 0; i < (t.tell + t.live) * 60 + 8; i++) { trav.update(1 / 60); g.t += 1 / 60; } ok(X.hits.length === 0, `${T}: not a pet on a floor above`); me.afq -= 14; }
  say(`least distances: trigger to landing ${(least[0] * 2).toFixed(1)} m, seam ${(least[1] * 2).toFixed(1)} m, gate ${(least[2] * 2).toFixed(1)} m; dry ground ${(least[3] * 2).toFixed(1)} m`);
  const one = k => TR.find(t => t.type === k), run = (t, secs, fn) => { for (let i = 0; i < secs * 60; i++) { if (fn) fn(i); S.frame(0, 0); } };
  /* counters */
  { const t = one('B'); arm(t); stand(t, 0, 0); let j = false; run(t, t.tell + t.live + 0.1, () => { if (!j && t.state === 'warn' && t.t > t.tell - 0.12) { j = true; S.jump(); } }); ok(j && X.hits.length === 0, 'Briar whip: jumped');
    arm(t); stand(t, 0, 0); run(t, 0.4); t.P.broken = true; t.P.onBreak({}); run(t, 1.5); ok(t.state === 'reset' && X.hits.length === 0 && ev.some(q => q[0] === 'cut') && !ev.some(q => q[0] === 'fire'), 'Briar whip: the bud cut in the warning, no sweep'); run(t, 6); ok(!t.P.broken, 'Briar whip: the bud grows back after its reset'); }
  { const t = one('S'); arm(t); stand(t, -2.6, 0); if (t.trig < 2.6) t.state = 'idle'; t.P.broken = true; t.P.onBreak({}); run(t, 1); ok(t.state === 'reset' && !ev.some(q => q[0] === 'fire'), 'Spore sac: popped from range, spent'); arm(t); stand(t, 0.2, 0); t.P.broken = true; t.P.onBreak({}); run(t, 0.1); ok(ev.some(q => q[0] === 'fire') && X.hits.length === 1, 'Spore sac: popped from inside, it bursts on the pet'); }
  { const t = one('V'); arm(t); stand(t, 0, 0); run(t, t.tell + 0.1); ok(X.mods.afsnare === 0 && X.hits.length === 1, 'Root snare: gripped'); me.dodge = { t: 0, dur: 0.3 }; S.frame(0, 0); ok(X.mods.afsnare === undefined, 'Root snare: a roll breaks the grip'); me.dodge = null;
    arm(t); stand(t, 0, 0); run(t, t.tell + 0.1); t.P.broken = true; t.P.onBreak({}); ok(X.mods.afsnare === undefined && t.state === 'reset', 'Root snare: its tip broken, it lets go'); arm(t); stand(t, 0, 0); run(t, t.tell - 0.05); me.dodge = { t: 0, dur: 0.9 }; run(t, t.live + 0.1); me.dodge = null; ok(X.hits.length === 0, 'Root snare: rolled through'); }
  { const t = one('E'); arm(t); for (const s of K.STONES) { arm(t); stand(t, s, 0); run(t, t.tell + t.live + 0.1); ok(X.hits.length === 0, `Charged pool: dry on the stone at ${s}`); } arm(t); stand(t, -3.4, 0); run(t, t.tell + t.live + 0.05); ok(X.hits.length === 0 && t.state === 'reset', 'Charged pool: waited out'); }
  { const t = one('T'); arm(t); stand(t, -2.4, 0); run(t, t.tell + t.live + 0.05); const x0 = me.x; for (let i = 0; i < 90; i++) S.frame(t.ux, t.uy); ok(X.hits.length === 0 && Math.hypot(me.x - t.x, me.y - t.y) > 2, 'Tide jet: crossed after the splash'); }
  { const t = one('R'); arm(t); stand(t, -0.8, -0.3); const at = []; run(t, t.tell + t.live + 0.1, () => { if (t.state === 'live') for (const s of [0, 1]) if (K.covers(t, ...loc(t, s ? 0.8 : -0.8, s ? 0.3 : -0.3), 0.05, t.t / t.live)) at.push(s); }); ok(at[0] === 0 && at[at.length - 1] === 1 && at.indexOf(1) > 5, 'Falling shale: two offset impacts, one after the other'); }
  /* the final escape: with everything else in reach already covered the newest hazard waits, and warns as soon as a way out opens */
  { const t = one('T'); arm(t); stand(t, 0, 0); X.zones.push({ kind: 'warn', own: 'enemy', x: me.x + 3.2, y: me.y, r: 3, life: 1.2 }, { kind: 'warn', own: 'enemy', x: me.x - 3.2, y: me.y, r: 3, life: 1.2 }, { kind: 'warn', own: 'enemy', x: me.x, y: me.y + 3.4, r: 3, life: 1.2 }, { kind: 'warn', own: 'enemy', x: me.x, y: me.y - 3.4, r: 3, life: 1.2 });
    run(t, 1); ok(t.state === 'idle' && ev.filter(q => q[0] === 'delay').length === 1, 'a warning that would close the final escape waits'); X.zones.length = 0; run(t, 0.35); ok(t.state === 'warn', 'and comes when a way out is open');
    arm(t); stand(t, 0, 0); X.zones.push({ kind: 'warn', own: 'enemy', x: me.x + 2, y: me.y, r: 1.5, life: 1 }); run(t, 0.1); ok(t.state === 'warn', 'one other hazard with a way out delays nothing'); X.zones.length = 0;
    arm(t); stand(t, 0, 0); run(t, 0.3); ok(trav.delay(t.ix, 1) && t.state === 'idle', 'traverse.delay puts a warning off'); run(t, 0.8); ok(t.state === 'idle', '(for as long as asked)'); run(t, 0.3); ok(t.state === 'warn', '(and no longer)'); }
  /* bosses and beasts */
  { const t = one('E'), boss = { af: { kind: 'boss', actor: 7 }, x: t.x + 0.5, y: t.y + 0.6, r: 0.6, boss: true, hp: 1000, maxhp: 1000, afq: t.zq, fl: 0 }, mon = { af: { kind: 'mon', slot: 3 }, x: loc(t, -0.3, 0.6)[0], y: loc(t, -0.3, 0.6)[1], r: 0.3, hp: 100, maxhp: 100, afq: t.zq, fl: 0 };
    arm(t); X.mons.push(boss, mon); X.monHits.length = 0; stand(t, 0, dryOf(t)); run(t, t.tell + t.live + 0.1); let h = ev.filter(q => q[0] === 'hit' && q[1].victim === 'boss'); ok(h.length === 1 && h[0][1].actor === 7 && h[0][1].stagger > 0 && !h[0][1].resisted, `a boss is staggered by its first (${h[0] && h[0][1].stagger} s)`); ok(X.monHits.length === 1 && X.monHits[0][0] === mon, 'an ordinary monster is hurt once');
    ok(trav.resist(7, 'E') && !trav.resist(7, 'T') && !trav.resist(8, 'E'), 'it then resists that mechanism alone'); run(t, t.reset + t.tell + t.live + 0.2); h = ev.filter(q => q[0] === 'hit' && q[1].victim === 'boss'); ok(h.length === 2 && h[1][1].resisted && h[1][1].stagger === 0, 'the second within 20 s does not stagger it'); g.t += 21; ok(!trav.resist(7, 'E') && trav.hitBoss(7, 'E').stagger > 0, 'after 20 s it can be staggered again'); X.mons.length = 0; }
  function dryOf(t) { return t.dry * 1.7; }
  { const t = one('T'); arm(t); stand(t, 0, 0); run(t, 0.5); S.trav.destroy(); ok(!X.mods.afsnare, 'the module lets go on leaving'); }
}
console.log(fails ? `${fails} of ${n} checks FAILED` : `ok ${n} checks`); process.exit(fails ? 1 : 0);
