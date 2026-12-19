// (v571 R13) Rift 13's foundation: the hall (the die, the doors), Fear (200 monsters, the wells, the camera's roll), screenshots
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__R13_GL = 1; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(gl => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; if (gl) window.__NG_GL = 1; }, !!process.env.GL);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (k % 30 === 5) console.log('state', k, stt); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const res = {};
  // the hall: a fresh run (die forced to 1: Fear first, for the test), roll by standing at the die
  await M(() => { const P = window.__pp; P.riftState().r13 = { run: 0, die: 0, done: '' }; });
  await stage(0); await run(1.2); await snap('hall-0');
  await M(() => { const D = window.__pp.arc.game._dbg; const o = D.RIFT.objs.find(q => q.label === 'Roll the die'); D.me.x = o.x; D.me.y = o.y + 1.8; D.me.vx = D.me.vy = 0; });
  await run(1.4); await snap('hall-roll'); await run(2.6); await snap('hall-rolled');
  res.hall = await M(() => { const P = window.__pp; return { r13: P.riftState().r13, goal: window.__pp.arc.game._dbg.RIFT.goal() }; });
  // Fear
  await stage(1); await run(1.0);
  res.fear = await M(() => { const D = window.__pp.arc.game._dbg; return { mons: D.mons.filter(m => !m.dead).length, reserve: (D.g.reserve || []).length, total: D.g.total, goal: D.RIFT.goal() }; });
  await snap('fear-start');
  // (v572 RF) the brood fights: four of each kind beside the pet (god mode), their tells counted, the 3D pictures baked
  res.fight = await M(async () => { const D = window.__pp.arc.game._dbg, me = D.me, seen = {}, T0 = D.g.t; me.x = 9.5; me.y = 50.5; const near = D.mons.filter(m => !m.dead).sort((a, b) => Math.hypot(a.x - 9, a.y - 50) - Math.hypot(b.x - 9, b.y - 50));
    const by = {}; for (const m of D.mons.concat(D.g.reserve || [])) if (!m.dead && (by[m.type] = by[m.type] || []).length < 3) by[m.type].push(m);
    let i = 0; for (const t in by) for (const m of by[t]) { const a = i++ * 0.55; m.x = me.x + Math.cos(a) * 3.2; m.y = me.y + Math.sin(a) * 2.2; m.cd = 0; if (D.g.reserve && D.g.reserve.includes(m)) { D.g.reserve.splice(D.g.reserve.indexOf(m), 1); D.mons.push(m); } }
    while (D.g.t - T0 < 6) { for (const m of D.mons) if (!m.dead && m.r13a) seen[m.type] = (seen[m.type] || 0) + 1; await new Promise(r => requestAnimationFrame(r)); }
    const S = window.R13_FEAR_BROOD; return { tells: seen, baked: S ? S.stats.baked : -1, active: S ? S.active() : null, hp: Math.round(me.hp) }; });
  await snap('fear-fight');
  // onto the first well's pad
  await M(() => { const D = window.__pp.arc.game._dbg, w = D.M.marks.a[0]; D.me.x = w.x; D.me.y = w.y; for (const m of D.mons) m.frozen = 99; }); await run(0.12); await M(() => window.__pp.arc.game.key('jump', true));   /* (R13 TV: a fresh Jump press (TRAVERSE) launches; touching does not) */ 
  await run(0.5); await snap('fear-jump-a'); await run(0.4); await snap('fear-jump-b'); await run(1.5); await snap('fear-ceiling');
  res.ceiling = await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(3), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1), surf: D.RIFT.surfAt(D.me.x, D.me.y) }; });
  // along the awning onto the wall
  await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 34; D.me.y = 9; }); await run(1.5); await snap('fear-wall');
  res.wall = await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(3) }; });
  // kill everything: (R13 RM) the teleporter opens under the pet (Azathoth waits in its own room: tests/_r13-rooms.js); no guardian on the map
  await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 9.5; D.me.y = 51.5; for (const m of D.mons.concat(D.g.reserve || [])) { if (!m.dead && !m.boss) { m.hp = 0; m.dead = true; } } D.g.reserve.length = 0; });
  await run(1.5); res.after = await M(() => { const D = window.__pp.arc.game._dbg; return { goal: D.RIFT.goal(), done: D.RIFT.done, roll: D.g.roll.a }; }); res.after.noBoss = await M(() => !window.R13_AZA.S); await snap('fear-teleporter');
  console.log(JSON.stringify(res)); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
