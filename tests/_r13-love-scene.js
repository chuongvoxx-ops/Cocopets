// (R13 Love scene) screenshots of Evermore's scenery: the lagoon, the forest, the Heart Orchid, the amber drop, the floors (HTML=... OUT=... node tests/_r13-love-scene.js)
// STUDIO=1: also each model's picture alone (OUT/studio-NAME.png); SPOTS='name:x,y[,zoom];...' to pick the views; LOW=1 lowFx; NOGL=1 the 2D pictures; OFF=1 the stage as before
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13ls'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|scene|SCENE|GLM/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; if (o.off) window.__R13_SCENE = 0; }, { nogl: !!process.env.NOGL, off: !!process.env.OFF });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 2; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 2); });
  const t0 = Date.now();
  for (let k = 0; k < 1500; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  console.log('load s', ((Date.now() - t0) / 1000).toFixed(1));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; });
  await M(() => { const D = window.__pp.arc.game._dbg; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  const at = async (x, y, n, secs, zoom) => { await M(([x, y, z]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 9 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y, zoom || 0]); await run(secs || 1.5); await snap(n); };
  const spots = (process.env.SPOTS || 'start:10,56.5;road:17,52;west:26,40;east:57,40.5;orchid:42,47,0.75;shelf:14,9;leaf:35,10;amber:52,10;trunk:6.5,22;overview:40,32,0.45').split(';').map(s => { const [n, p] = s.split(':'); const [x, y, z] = p.split(',').map(Number); return [n, x, y, z]; });
  for (const [n, x, y, z] of spots) await at(x, y, n, 1.8, z);
  const st = await M(() => { const S = window.R13_LOVE_SCENE; const D = window.__pp.arc.game._dbg; return { scene: S ? S.stats : null, gap: D && D.PB ? D.PB.gap : null, zoom: D.g.zoom, marks: { O: D.M.marks.O, A: D.M.marks.A, a: D.M.marks.a, b: D.M.marks.b } }; });
  console.log(JSON.stringify(st));
  if (process.env.STUDIO) { const names = ['orchid', 'amber', 'amberS', 'leaf0', 'leaf1', 'fern0', 'fern1', 'brom', 'fungi', 'lantern', 'vine0', 'vine1', 'spray0', 'spray1'];
    for (const n of names) { const url = await M(([n, p]) => window.R13_LOVE_SCENE.picURL(n, p), [n, +(process.env.SPX || 96)]); if (url) fs.writeFileSync(`${OUT}/studio-${n}.png`, Buffer.from(url.split(',')[1], 'base64')); }
    console.log('bake', JSON.stringify(await M(() => ['orchid', 'amber', 'leaf0', 'fern0'].map(n => [n, window.R13_LOVE_SCENE.timeBake(n, 48)])))); }
  // frame cost: average frame time over 60 frames on the ring by the launch orchid
  await M(() => { const D = window.__pp.arc.game._dbg; D.g.zoomP = 1; D.g.zoomT = 0; D.me.x = 28; D.me.y = 36; }); await run(3);
  const perfAt = () => M(async () => { const D = window.__pp.arc.game._dbg; D.me.x = 28; D.me.y = 36; const ts = []; D.g.prof = {}; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } const P = D.g.prof; D.g.prof = null; ts.sort((a, b) => a - b); const pr = {}; for (const k in P) pr[k] = +(P[k] / 60).toFixed(2); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1), prof: pr }; });
  console.log('perf on', JSON.stringify(await perfAt()));
  // what the scenery costs a frame: the lagoon backdrop (with what hangs under the rims) and the stage's drawGround (the forest over the floor)
  console.log('split', JSON.stringify(await M(async () => { const D = window.__pp.arc.game._dbg, E = window.GAP_EXT.r13evermore, R = D.RIFT, acc = { back: 0, ground: 0, n: 0 }, b0 = E.back, g0 = R.drawGround;
    E.back = function () { const t = performance.now(); const r = b0.apply(this, arguments); acc.back += performance.now() - t; return r; }; R.drawGround = function () { const t = performance.now(); const r = g0.apply(this, arguments); acc.ground += performance.now() - t; acc.n++; return r; };
    for (let i = 0; i < 60; i++) await new Promise(r => requestAnimationFrame(r)); E.back = b0; R.drawGround = g0; const S = window.R13_LOVE_SCENE.stats; return { back: +(acc.back / 60).toFixed(2), ground: +(acc.ground / 60).toFixed(2), n: acc.n, sky: +(S.skyT || 0).toFixed(2), under: +(S.backT || 0).toFixed(2) }; })));
  await M(() => { window.__R13_SCENE = 0; }); await run(0.5); console.log('perf off', JSON.stringify(await perfAt())); await M(() => { window.__R13_SCENE = 1; });
  // closing the dungeon lets every picture go
  await M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(500);
  console.log('after close', JSON.stringify(await M(() => { const S = window.R13_LOVE_SCENE.stats; return { live: S.live, pics: S.pics, released: S.released }; })));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
