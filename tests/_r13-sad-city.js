// (R13 Sadness folded town) screenshots of the folded drowned town under Mirror Lake: on the street, mid-flight through the roofs' well,
// on the lake's underside and on the wall; its stats, memory and frame cost (HTML=... OUT=... [GL=0] [LOW=1] [OFF=1] node tests/_r13-sad-city.js)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13sad-city'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|SCENE|CITY|GLM|shader/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.gl; window.__R13_NOBUDGET = 1; if (o.off) window.__R13_SCENE = 0; if (o.rm) window.__RM = 1; }, { gl: process.env.GL === '0' ? 0 : 1, off: !!process.env.OFF, rm: !!process.env.RM });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 3; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 3); });
  const t0 = Date.now();
  for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  console.log('load s', ((Date.now() - t0) / 1000).toFixed(1));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 900000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  // wait for the folded town's layers (made a step a frame)
  for (let i = 0; i < 400; i++) { const r = await M(() => window.R13_SAD_CITY && window.__R13_SCENE !== 0 ? window.R13_SAD_CITY.stats : null); if (!r || r.ready) break; await run(0.2); }
  console.log('city', JSON.stringify(await M(() => window.R13_SAD_CITY ? window.R13_SAD_CITY.stats : null)));
  const hideUI = async on => M(on => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.boss) { m.hp = 0; m.dead = true; } }, on);
  const at = async (x, y, n, secs, zoom) => { await M(([x, y, z]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 12 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y, zoom || 0]); await run(secs || 1.5); await snap(n); console.log('spot', n, JSON.stringify(await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(2), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1) }; }))); };
  const spots = (process.env.SPOTS || 'street:20,52;pier:10.5,57.5;roofs:36,43;under:14,8;wall:36,8').split(';').map(s => { const [n, p] = s.split(':'); const [x, y, z] = p.split(',').map(Number); return [n, x, y, z]; });
  for (const [n, x, y, z] of spots) await at(x, y, n, 2.2, z);
  // mid-flight through the roofs' well (the half turn)
  if (!process.env.NOFLY) { await M(() => { const D = window.__pp.arc.game._dbg; D.g.zoomP = 1; D.g.zoomT = 0; D.me.x = 33; D.me.y = 40; }); await run(1.5); await M(() => { const D = window.__pp.arc.game._dbg, w = D.M.marks.a[0]; D.me.x = w.x; D.me.y = w.y; }); await run(0.12); await M(() => window.__pp.arc.game.key('jump', true));   /* (R13 TV: a fresh Jump press (TRAVERSE) launches; touching does not) */ 
    for (let i = 0; i < 6; i++) { await run(0.2); if (i === 2 || i === 4) { await snap('fly' + i); console.log('fly', i, JSON.stringify(await M(() => ({ roll: +window.__pp.arc.game._dbg.g.roll.a.toFixed(2) })))); } } await run(1.5); await snap('fly-land'); }
  // frame cost at the pier (the lake all round), with and without the folded town
  const perfAt = () => M(async () => { const D = window.__pp.arc.game._dbg; D.me.x = 20; D.me.y = 52; const ts = []; D.g.prof = {}; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } const P = D.g.prof; D.g.prof = null; ts.sort((a, b) => a - b); const pr = {}; for (const k in P) pr[k] = +(P[k] / 60).toFixed(2); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1), prof: pr }; });
  await M(() => { const D = window.__pp.arc.game._dbg; D.g.zoomP = 1; D.g.zoomT = 0; D.me.x = 20; D.me.y = 52; }); await run(1.5);
  console.log('perf city', JSON.stringify(await perfAt()));
  await M(() => { window.__R13_CITY_OFF = 1; }); await run(0.5); console.log('perf nocity', JSON.stringify(await perfAt())); await M(() => { window.__R13_CITY_OFF = 0; });
  const st = await M(() => ({ city: window.R13_SAD_CITY ? window.R13_SAD_CITY.stats : null, scene: window.R13_SAD_SCENE ? (({ gl, pics, flat }) => ({ gl, pics, flat }))(window.R13_SAD_SCENE.stats) : null }));
  console.log(JSON.stringify(st));
  // the dungeon's close lets everything go
  await M(() => { const P = window.__pp; P.closeArcade(true); }); await page.waitForTimeout(500);
  console.log('released', JSON.stringify(await M(() => window.R13_SAD_CITY ? (({ ready, bytes, released }) => ({ ready, bytes, released }))(window.R13_SAD_CITY.stats) : null)));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
