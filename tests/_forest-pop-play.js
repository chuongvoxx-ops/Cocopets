// (AF-pop, W3) Ancient Forest: the population and the six species of the slice on the REAL stage.
//   HTML=test.html SHOTS=1 SHOTDIR=/abs/dir /home/claude/work/slot.sh node tests/_forest-pop-play.js
// One page: the forest entered by its own door, then
//   1 bodies: the packs round the pet, the engine's monster list, the level;
//   2 each species' attack on the engine's own resolver: tell seconds, reach, that it lands, that it misses another floor;
//   3 a solo hunt of a whole pack a species with the pet's real normal attack and strong moves: seconds, against 60..100 s;
//   4 a kill's payout: one af:pop:dead, the engine's own experience;
//   5 an evacuation by the real director: tells gone, bodies out of view first, the census;
//   6 cost: the engine's update and draw with a grazing pack in view beside the same ground with no bodies (this machine only);
//   7 captures of each species (SHOTS=1).
const { open } = require('./_forest-world-lib'); const { floorDef, load } = require('./_forest-pop-lib'), NS = load({}).AF_POP.NS, POOL = load({}).AF_POP.C.POOL;
let n = 0, bad = 0; const ok = (c, m) => { n++; console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) bad++; return !!c; };
const LV = +(process.env.LVL || 36), GEAR = +(process.env.GEAR || 0.6), STAGE = +(process.env.STAGE || 3), only = process.env.ONLY ? process.env.ONLY.split(',') : null, want = k => !only || only.includes(k);
const PACKS = { brinebuck: 'AF01-I', saltstilt: 'AF01-H', lockclaw: 'AF01-F', capback: 'AF04-K', reedvolt: 'AF04-C', veilwing: 'AF05-K' };
const SPEC = { brinebuck: [0.85, 4.5, 'line', 3], saltstilt: [0.65, 2, 'line', 1.5], lockclaw: [0.95, 2, 'cone', 1.3], capback: [1, 1.5, 'circle', 1.6], reedvolt: [0.9, 4, 'line', 2.2], veilwing: [1, 1.25, 'circle', 2.6] };
(async () => {
  const T = await open({ lvl: LV, inject: process.env.SEED ? '{ let q = ' + (+process.env.SEED) + '; Math.random = () => { q = (q + 0x6D2B79F5) | 0; let t = Math.imul(q ^ (q >>> 15), 1 | q); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }\n' : undefined })   /* SEED=n: the same pet in two builds */, { page, errors } = T; const t00 = Date.now();
  page.on('console', m => { if (m.type() === 'warning' && /AF/.test(m.text())) errors.push('warn: ' + m.text().slice(0, 300)); });
  await page.evaluate(([g, k]) => { const s = window.__pp.st; s.wepLeg = g; s.stage = k; }, [GEAR, STAGE]); await T.enter(); await T.frames(5);
  /* the page's helpers: the stage stepped by the engine's own update */
  await page.evaluate(() => { const P = window.__pp, A = window.__AF, G = () => P.arc.game, D = () => G()._dbg, pop = () => D().RIFT.made.pop, W = () => D().RIFT.made.world, U = window.U = {};
    U.pop = pop; U.D = D; U.W = W; U.step = k => { for (let i = 0; i < k; i++) G().update(1 / 60); };
    U.hab = key => A.sites().find(s => s.id === key).hab;
    U.go = (key, dx, dy) => { const h = U.hab(key), me = D().me; W().place(me, h.pack[0] + dx, h.pack[1] + dy, h.pack[2]); me.z = 0; me.jump = null; D().cam.x = me.x; D().cam.y = me.y; W().slow(); pop().slow(0.2); };
    U.bodies = key => pop().bodies().filter(m => m.af.hab === U.hab(key).ix).sort((a, b) => a.af.n - b.af.n);
    U.god = v => { P.st.dun.god = v; }; });
  /* 1 */
  let r = await page.evaluate(() => { const D = U.D(), p = U.pop(); U.step(60); return { L: p.level(), made: Object.keys(D.RIFT.made), bodies: p.count(), mons: D.mons.filter(m => !m.dead).length, af: D.mons.every(m => m.af), cen: p.census(), n: D.F.n, atk: D.ST.atk, hp: D.ST.hp, god: window.__pp.st.dun.god }; });
  ok(r.made.includes('pop') && r.made.includes('species') && r.made.includes('hunt'), `the stage made ${r.made.join(', ')}`); ok(r.L === LV && r.cen.total === NS, `level ${r.L}, ${NS} slots counted, the stage's floor ${r.n}; the pet: ${r.atk} attack, ${r.hp} health (stage 3, weapon power ${GEAR})`);
  ok(r.bodies === r.mons && r.af && r.bodies <= POOL, `${r.bodies} bodies near the tent, and they are all the engine's monsters`);
  /* 2 */
  if (want('attack')) for (const id in PACKS) { const [tell, reach, shape, dist] = SPEC[id];
    const q = await page.evaluate(([id, key, dist]) => { const D = U.D(), g = D.g, me = D.me, W = U.W(), p = U.pop(), h = U.hab(key); U.go(key, 0, 5); U.step(20);
      const all = U.bodies(key), m = all.find(b => !b.af.calf && b.af.n === (id === 'lockclaw' ? 0 : 1)) || all[0]; if (!m) return { none: true }; const cap = p.C.POOL; for (const o of p.bodies()) if (o !== m) p._dbg.retire(o, 'test'); p.C.POOL = 1;
      const a0 = Math.atan2(h.pack[1] - m.y, h.pack[0] - m.x) || 0, out = {};
      for (const floor of [0, 1]) { p._dbg.strip(m); m.aggro = false; U.step(2); W.place(me, m.x + Math.cos(a0) * dist, m.y + Math.sin(a0) * dist, h.pack[2]); m.aggro = true; m.cd = 0; m.afAtk = null; m.stun = m.freeze = m.chill = 0; if (floor) { me.afq += 16; me.afx = me.x; me.afy = me.y; }
        const X = D.X, hp = X.hurtPet; let z0 = null, born = 0, struck = 0, len = 0, blows = 0, zs = new Set(), tells = 0; const canHurt = D.RIFT.canHurt;
        D.RIFT.canHurt = (s, o) => { const v = canHurt(s, o); if (v && s === m && !(m.atkCd <= 0 && !m.afAtk)) blows++; return v; };
        for (let i = 0; i < 420; i++) { if (floor) { me.afx = me.x; me.afy = me.y; } me.inv = 0; me.vx = me.vy = 0; G1(); for (const z of D.zones) if (z.src === m && z.kind === 'warn' && !zs.has(z)) { zs.add(z); tells++; if (!z0) { z0 = z; born = g.t; } if (z.max === z0.max && z.shape === z0.shape && Math.abs(g.t - born) < 0.01) len += z.len || 0; }
          if (z0 && !struck && !D.zones.includes(z0)) struck = g.t; if (struck && !m.afAtk) break; }
        D.RIFT.canHurt = canHurt; out[floor] = { tells, tell: struck - born, life: z0 && z0.max, shape: z0 && (z0.shape || 'circle'), len, r: z0 && z0.r, from: z0 && Math.hypot(z0.x - m.x, z0.y - m.y), blows }; }
      function G1() { window.__pp.arc.game.update(1 / 60); }
      p.C.POOL = cap; return out; }, [id, PACKS[id], dist]);
    if (!ok(!q.none && q[0].tells > 0, `${id}: it attacks on the real stage`)) continue; const a = q[0], got = id === 'saltstilt' ? a.len + 0.55 : shape === 'circle' ? a.r : a.len;
    ok(a.shape === shape && Math.abs(a.life - tell) < 1e-6 && Math.abs(a.tell - tell) < 0.035, `${id}: tell ${a.tell.toFixed(2)} s (${tell} s), a ${a.shape}`); ok(Math.abs(got - reach) < 0.03, `${id}: reach ${(got * 2).toFixed(1)} m (${reach * 2} m)`);
    ok(a.blows > 0, `${id}: it lands on a pet that stays (${a.blows} blow${a.blows > 1 ? 's' : ''} through hurtPet)`); ok(q[1].tells === 0 && q[1].blows === 0, `${id}: with the pet 4 m above, no tell and no blow`); }
  /* 7: the captures, before the hunts thin the packs */
  if (process.env.SHOTS && want('shots')) for (const id in PACKS) { await page.evaluate(key => { U.god(true); U.go(key, 0, 6.5); U.step(240); }, PACKS[id]); await T.frames(12); await T.shot('pop-' + id + '-idle');
    await page.evaluate(([key, id, dist]) => { const D = U.D(), h = U.hab(key), ms = U.bodies(key).filter(m => !m.af.calf); for (const m of ms) { m.aggro = false; } const m = ms[1] || ms[0]; if (!m) return; const a = Math.atan2(h.pack[1] - m.y, h.pack[0] - m.x); U.W().place(D.me, m.x + Math.cos(a) * dist, m.y + Math.sin(a) * dist, h.pack[2]); D.cam.x = D.me.x; D.cam.y = D.me.y; m.aggro = true; m.cd = 0; for (let i = 0; i < 200; i++) { window.__pp.arc.game.update(1 / 60); if (m.afAtk && m.afAtk.z && m.afAtk.z.life < m.afAtk.z.max * 0.35) break; } }, [PACKS[id], id, SPEC[id][3]]);
    await T.frames(1); await T.shot('pop-' + id + '-tell'); }
  /* 6 */
  if (want('cost')) { const q = await page.evaluate(async () => { const D = U.D(), g = D.g, p = U.pop(), hunt = D.RIFT.made.hunt, key = ['AF05-H', 'AF01-I', 'AF04-C', 'AF05-K', 'AF01-H', 'AF04-K', 'AF01-A'].find(k => !hunt.held(U.hab(k).ix)), out = { key };   /* (a territory a boss holds is empty by rule) */ U.god(true); const wait = k => new Promise(async r => { for (let i = 0; i < k; i++) await new Promise(q => requestAnimationFrame(q)); r(); });
      const cap = p.C.POOL; for (const mode of ['none', 'pack', 'none2', 'pack2']) { if (mode.startsWith('none')) { p.C.POOL = 0; for (const m of p.bodies()) p._dbg.retire(m, 'test'); } else p.C.POOL = cap; U.go(key, 0, 4.5); D.me.ride = {}; U.step(120); await wait(20); let u = 0; for (let i = 0; i < 300; i++) { const a = performance.now(); window.__pp.arc.game.update(1 / 60); u += performance.now() - a; }
        g.prof = {}; await wait(40); const pr = Object.assign({}, g.prof); g.prof = null; out[mode] = { bodies: p.count(), upd: +(u / 300).toFixed(3), draw: +(Object.values(pr).reduce((a, b) => a + b, 0) / 40).toFixed(2), pieces: Object.fromEntries(Object.entries(pr).map(([k, v]) => [k, +(v / 40).toFixed(2)])) }; }
      D.me.ride = null; p.C.POOL = cap; out.slow = p.stats.slowMs / p.stats.slowN; return out; }); console.log('  cost (this machine, software GL, relative only)', JSON.stringify(q)); ok(q.pack.bodies >= 5 && q.none.bodies === 0, `cost measured: ${q.pack.bodies} bodies, update ${q.none.upd}/${q.none2.upd} -> ${q.pack.upd}/${q.pack2.upd} ms, draw ${q.none.draw}/${q.none2.draw} -> ${q.pack.draw}/${q.pack2.draw} ms; the packs' 5 Hz pass ${q.slow.toFixed(2)} ms`); }
  /* 3 */
  if (want('hunt')) { const rows = []; for (const id in PACKS) {
    const q = await page.evaluate(([key, id]) => { const D = U.D(), g = D.g, me = D.me, p = U.pop(), h = U.hab(key), ev = []; U.god(true); U.go(key, 0, 7); U.step(30); const A = window.__AF, off = A.on('af:pop:dead', e => ev.push(e)), ms0 = U.bodies(key).length, S0 = window.__pp.st, xp0 = (S0.dlv = +S0.dlv, S0.dxp || 0), lv0 = S0.dlv, x = h.ix, hpAll = U.bodies(key).reduce((s, m) => s + m.maxhp, 0);
      const t0 = g.t; let walk = 0, tEnd = null, near = 0; const st = D.stick; Object.assign(st, { id: 9, ox: 0, oy: 0, x: 0, y: 0, t0: g.t, far: 99 });
      for (let i = 0; i < 60 * 240; i++) { const ms = U.bodies(key); if (!ms.length) { tEnd = g.t; break; } let m = null, bd = 1e9; for (const o of ms) { const d = Math.hypot(o.x - me.x, o.y - me.y); if (d < bd) { bd = d; m = o; } }
        const dx = m.x - me.x, dy = m.y - me.y, d = bd || 1; if (d > 2.6) { st.x = dx / d * 46; st.y = dy / d * 46; if (d > 5) walk += 1 / 60; } else { st.x = -dy / d * 24; st.y = dx / d * 24; near += 1 / 60; }
        g.tapAim = null; if (d < 6) g.tapBuf = 0.2; if (i % 20 === 0 && d < 5) { D.useStrong('strong'); D.useStrong('s2'); D.useStrong('s3'); } window.__pp.arc.game.update(1 / 60); }
      st.id = null; off(); const txs = new Set(ev.map(e => e.tx)); return { n: ms0, killed: ev.filter(e => e.hab === x).length, uniq: txs.size === ev.length, other: ev.filter(e => e.hab !== x).length, secs: tEnd == null ? null : tEnd - t0, walk, hp: hpAll, xp: S0.dlv > lv0 ? 1e6 + S0.dxp : S0.dxp - xp0, lv: S0.dlv, left: U.bodies(key).length }; }, [PACKS[id], id]);
    rows.push([id, q]); console.log(`  hunt ${id} ${PACKS[id]}: ${JSON.stringify(q)}`); ok(q.killed === q.n && q.uniq && q.xp > 0, `${id}: the pack of ${q.n} hunted down, one af:pop:dead a body, each its own transaction, ${q.xp >= 1e6 ? 'a level' : q.xp} experience by the engine's rules`);
    ok(q.secs != null && q.secs - q.walk >= 60 && q.secs - q.walk <= 100, `${id}: ${q.secs == null ? 'unfinished' : (q.secs - q.walk).toFixed(0)} s of fighting (the brief's 60..100 s, travel left out)`); } 
    const v = rows.filter(q => q[1].secs).map(q => q[1].secs - q[1].walk); console.log(`  mean ${(v.reduce((a, b) => a + b, 0) / v.length).toFixed(0)} s over ${v.length} packs`); }
  /* 5 */
  if (want('evac')) { const q = await page.evaluate(() => { const D = U.D(), p = U.pop(), key = 'AF01-L', h = U.hab(key); U.god(true); U.go(key, 0, 5); U.step(60); const had = U.bodies(key).length, hunt = D.RIFT.made.hunt; hunt.force({ place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] });
      const held = hunt.holds().map(x => x.hab); let inSight = 0, t = 0; const vis = new Map(), all = new Set(p.bodies()); for (; t < 12; t += 1 / 60) { window.__pp.arc.game.update(1 / 60); for (const m of all) { if (m.afGone && !m._c) { m._c = 1; if (vis.get(m)) inSight++; } if (!m.afGone) vis.set(m, p.inView(m.x, m.y, 0)); } if (!U.bodies(key).length && t > 2.2) break; }
      const c = p.census(); return { had, held: held.includes(h.ix), left: U.bodies(key).length, inSight, t, total: c.total, away: c.away, tells: D.zones.filter(z => z.src && z.src.af && held.includes(z.src.af.hab)).length, ore: hunt.holds().every(x => x.ore) }; });
    console.log('  evacuation', JSON.stringify(q)); ok(q.had > 0 && q.held && q.left === 0 && q.inSight === 0 && q.tells === 0 && q.total === NS && q.ore, `an arrival at 01: the pack in view ran off in ${q.t.toFixed(1)} s, none vanished in sight, no tell left, census ${NS} (${q.away} away), ore stays`); }
  ok(!errors.length, `no page errors ${errors.slice(0, 4).join(' | ')}`);
  console.log(`${bad ? bad + ' of ' + n + ' FAILED' : 'forest pop play: ' + n + ' checks passed'} (${((Date.now() - t00) / 1000).toFixed(0)} s)`); await T.browser.close(); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('CRASH', e.message.slice(0, 1500)); process.exit(2); });
