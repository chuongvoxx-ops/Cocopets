// (R13 Love city) screenshots of Evermore's folded forest seen through the gaps (HTML=... OUT=... node tests/_r13-love-city.js)
// SPOTS='name:x,y[,zoom[,roll]];...' the views (roll: hold the camera's roll there, in radians, for a mid-flight view); STUDIO=1 each model's
// picture per layer (OUT/city-TYPE-LAYER.png); LOW=1 lowFx; NOGL=1 the 2D pictures; CITY=0 the lagoon alone (as v580); OFF=1 no scene
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13city'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|scene|SCENE|GLM|CITY/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; if (o.off) window.__R13_SCENE = 0; if (o.city0) window.__R13_CITY = 0; if (o.calm) window.__CALM = 1; }, { nogl: !!process.env.NOGL, off: !!process.env.OFF, city0: process.env.CITY === '0' });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(([low, calm]) => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; if (calm) { try { reduceMotion = true; } catch (e) {} } for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; }, [!!process.env.LOW, !!process.env.CALM]);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; if (window.__HOLDROLL != null) D.g.roll.a = window.__HOLDROLL; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 2; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 2); });
  const t0 = Date.now();
  for (let k = 0; k < 1500; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  console.log('load s', ((Date.now() - t0) / 1000).toFixed(1));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  const at = async (x, y, n, secs, zoom, roll) => { await M(([x, y, z, r]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; D.g.zoomP = z || 1; D.g.zoomT = z ? 99 : 0; window.__HOLDROLL = r == null || isNaN(r) ? null : r; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 9 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y, zoom || 0, roll]); await run(secs || 1.5); await snap(n);
    return M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(2), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1) }; }); };
  const spots = (process.env.SPOTS || 'floor:12,55;west:25,38;fall:21,27,0.6;flight:20,24,0.8,1.57;shelf:14,9;trunk:6.5,22;east:57,40.5;overview:40,32,0.45').split(';').map(s => { const [n, p] = s.split(':'); const [x, y, z, r] = p.split(',').map(Number); return [n, x, y, z, r]; });
  const rolls = {}; for (const [n, x, y, z, r] of spots) rolls[n] = await at(x, y, n, 2.2, z, r);
  if (process.env.DBGS) { const [n, x, y, z, r] = spots[0]; for (const d of process.env.DBGS.split(',')) { await M(d => { window.__R13_CITYDBG = +d; }, d); await at(x, y, n + '-dbg' + d, 1.0, z, r); } await M(() => { window.__R13_CITYDBG = 0; }); }
  await M(() => { window.__HOLDROLL = null; });
  console.log('rolls', JSON.stringify(rolls));
  console.log('city', JSON.stringify(await M(() => { const S = window.R13_LOVE_CITY; return S ? Object.assign({}, S.stats, { log: S.stats.log.slice(0, 24) }) : null; })));
  if (process.env.STUDIO) { for (const t of ['fig0', 'fig1', 'crown', 'bridge', 'curtain']) for (const li of [0, 2]) { const url = await M(([t, li, s]) => window.R13_LOVE_CITY.picURL(t, li, s), [t, li, +(process.env.SPX || 30)]); if (url) fs.writeFileSync(`${OUT}/city-${t}-${li}.png`, Buffer.from(url.split(',')[1], 'base64')); } }
  // frame cost: the backdrop's share (the lagoon and the folded forest) on the ring by the launch orchid and over the open gap
  for (const [n, x, y] of [['ring', 28, 36], ['gap', 21, 27]]) {
    await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.g.zoomP = 1; D.g.zoomT = 0; D.me.x = x; D.me.y = y; }, [x, y]); await run(4);
    console.log('split ' + n, JSON.stringify(await M(async ([x, y]) => { const D = window.__pp.arc.game._dbg, E = window.GAP_EXT.r13evermore, acc = { back: 0 }, b0 = E.back; D.me.x = x; D.me.y = y;
      E.back = function () { const t = performance.now(); const r = b0.apply(this, arguments); acc.back += performance.now() - t; return r; }; const ts = []; let last = performance.now();
      for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } E.back = b0; ts.sort((a, b) => a - b); const S = window.R13_LOVE_SCENE.stats, C = window.R13_LOVE_CITY ? window.R13_LOVE_CITY.stats : {};
      return { back: +(acc.back / 60).toFixed(2), city: +(S.cityT || 0).toFixed(2), sky: +(S.skyT || 0).toFixed(2), drawn: C.drawn, lit: C.lit, frame: +ts[30].toFixed(1) }; }, [x, y]))); }
  // the draw cost alone (pictures cached): the folded forest's layers into an offscreen buffer like the lagoon's, and the whole backdrop with it and without
  console.log('bench', JSON.stringify(await M(() => { const D = window.__pp.arc.game._dbg, C = window.R13_LOVE_CITY, E = window.GAP_EXT.r13evermore, W = innerWidth, H = innerHeight, kb = Math.max(0.5, (devicePixelRatio || 1) * 0.5), T = window.R13_LOVE_SCENE.live.X.Tz();
    const R = Math.hypot(W, H) / 2, x0 = W / 2 - R, y0 = H / 2 - R, w = R * 2, h = R * 2, cv = document.createElement('canvas'); cv.width = Math.ceil(w * kb); cv.height = Math.ceil(h * kb); const g = cv.getContext('2d'), o = { x0, y0, w, h, kb, W, H, T: T, cx: D.cam.x, cy: D.cam.y, t: D.g.t };
    for (let i = 0; i < 3; i++) C.layers(g, o); let t0 = performance.now(); for (let i = 0; i < 20; i++) { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, cv.width, cv.height); C.layers(g, o); } const city = (performance.now() - t0) / 20;
    const sc = document.createElement('canvas'); sc.width = W * (devicePixelRatio || 1); sc.height = H * (devicePixelRatio || 1); const sg = sc.getContext('2d'); sg.setTransform(devicePixelRatio || 1, 0, 0, devicePixelRatio || 1, 0, 0);
    const bo = { W, H, t: D.g.t, wx: D.cam.x * T, wy: D.cam.y * T, T, camX: D.cam.x, camY: D.cam.y }; const bt = () => { E.back(sg, bo); let t1 = performance.now(); for (let i = 0; i < 10; i++) E.back(sg, bo); return (performance.now() - t1) / 10; };
    const on = bt(); window.__R13_CITY = 0; const offT = bt(); window.__R13_CITY = 1; const on2 = bt(); window.__R13_CITYDBG = 15; const bare = bt(); window.__R13_CITYDBG = 4; const nof = bt(); window.__R13_CITYDBG = 0; window.__R13_CITY = 0; const off2 = bt(); window.__R13_CITY = 1;
    return { layers: +city.toFixed(2), backOn: +on.toFixed(2), backOff: +offT.toFixed(2), backOn2: +on2.toFixed(2), backBare: +bare.toFixed(2), backNoForest: +nof.toFixed(2), backOff2: +off2.toFixed(2), drawn: C.stats.drawn, T: +T.toFixed(1), kb }; })));
  await M(() => { window.__R13_CITY = 0; }); await run(0.6);
  console.log('split off', JSON.stringify(await M(async () => { const E = window.GAP_EXT.r13evermore, acc = { back: 0 }, b0 = E.back; E.back = function () { const t = performance.now(); const r = b0.apply(this, arguments); acc.back += performance.now() - t; return r; }; for (let i = 0; i < 60; i++) await new Promise(r => requestAnimationFrame(r)); E.back = b0; return { back: +(acc.back / 60).toFixed(2) }; })));
  await M(() => { window.__R13_CITY = 1; });
  await M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); }); await page.waitForTimeout(500);
  console.log('after close', JSON.stringify(await M(() => { const S = window.R13_LOVE_CITY ? window.R13_LOVE_CITY.stats : {}; return { live: S.live, mem: S.mem, pics: S.pics, released: S.released }; })));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
