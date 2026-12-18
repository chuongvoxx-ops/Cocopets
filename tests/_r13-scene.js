// (R13 Fear scene) screenshots of the cliff town's scenery: the sky, the houses, lanterns, the bell, the floors (HTML=... OUT=... node tests/_r13-scene.js)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13s'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|scene|SCENE/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; if (o.off) window.__R13_SCENE = 0; }, { nogl: !!process.env.NOGL, off: !!process.env.OFF });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 1; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 1); });
  const t0 = Date.now();
  for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  console.log('load s', ((Date.now() - t0) / 1000).toFixed(1));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; });
  // explore everything (the fog would hide the scenery), clear the monsters near the views
  await M(() => { const D = window.__pp.arc.game._dbg; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  const at = async (x, y, n, secs, zoom) => { await M(([x, y, z]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 9 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y, zoom || 0]); await run(secs || 1.5); await snap(n); };
  const spots = (process.env.SPOTS || 'start:9.5,50.5;bellS:38,39.5;bellN:38,23.5;bellZ:38,33,0.6;switch:20,44;shelves:55,31;cliff:66,31;terrace:37,49;market:12,9;wall:36,8;overview:30,30,0.5').split(';').map(s => { const [n, p] = s.split(':'); const [x, y, z] = p.split(',').map(Number); return [n, x, y, z]; });
  for (const [n, x, y, z] of spots) await at(x, y, n, 1.6, z);
  const st = await M(() => { const S = window.R13_FEAR_SCENE; const D = window.__pp.arc.game._dbg; return { scene: S ? S.stats : null, gap: D && D.PB ? D.PB.gap : null, zoom: D.g.zoom }; });
  console.log(JSON.stringify(st));
  // frame cost: average frame time over 2 s at the bell
  await M(() => { const D = window.__pp.arc.game._dbg; D.g.zoomP = 1; D.g.zoomT = 0; D.me.x = 31; D.me.y = 34; }); await run(4);
  const perfAt = () => M(async () => { const D = window.__pp.arc.game._dbg; D.me.x = 31; D.me.y = 34; const ts = []; D.g.prof = {}; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } const P = D.g.prof; D.g.prof = null; ts.sort((a, b) => a - b); const pr = {}; for (const k in P) pr[k] = +(P[k] / 60).toFixed(2); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1), prof: pr }; });
  console.log('perf on', JSON.stringify(await perfAt()));
  await M(() => { window.__R13_SCENE = 0; }); await run(0.5); console.log('perf off', JSON.stringify(await perfAt())); await M(() => { window.__R13_SCENE = 1; });
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
