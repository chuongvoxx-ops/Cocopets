// (v482 KM) the hush moth on the GPU, checked in play: the Silent Score (stage 1) started, a hush moth set beside a drum pad; it settles
// on the pad and silences it (its 'hush' pose: wings spread wide round the pad), its tether and wing shade laid on the GPU (KM-FX 924/925,
// folded into the environment's ground pass); a photo; then struck, it lets go (the shade fades). Page errors, GPU buffers after leaving.
// usage: HTML=<build> [DPR=3] node tests/_km-hush.js [out shots/v482-KM]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
(async () => {
  const DPR = +(process.env.DPR || 3), OUT = path.resolve(__dirname, '..', process.argv[2] || 'shots/v482-KM'); fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__CHO_GL = 1; window.__CHO_GLHQ = 1; window.__CHO_NOBUDGET = 1; window.__NG_GL = 1; window.__GLM_WARM = 1; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-km.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 1800000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.unlockAll = true; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon', 'basilica', 'colours']) P.riftState().seals[id] = 1; P.st.dun.best = 140; P.st.dlv = 95; if (self.PERF) PERF.noLens = true; });
  await page.evaluate(() => { const P = window.__pp; P.openMap(); P.dun.setMapTab('rift', true); P.riftState().prog.choir = 1; P.startRift('choir', 1); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 2400000 }); await page.evaluate(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 2400000 });
  const r = await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, me = D.me, CB = window.CHO_BROOD, fr = () => new Promise(r => requestAnimationFrame(r)), C = D.RIFT.self.amb.C;
    const pads = C.pads.filter(p => p.active !== false); if (!pads.length) return { pads: 0 };
    const pd = pads.sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y))[0];
    me.x = pd.x - 3; me.y = pd.y + 2.5; for (const m of D.mons) if (!m.dead && Math.hypot(m.x - pd.x, m.y - pd.y) < 10) { m.x += 40; m.y += 40; }
    const q = D.X.freeSpot(pd.x + 1.2, pd.y - 0.8, 0.5) || { x: pd.x + 1.2, y: pd.y - 0.8 }, m = D.X.spawnMon('hushmoth', q.x, q.y, { pack: 951, rift: true }); m.aggro = true; m.cd = 0;
    const t0 = D.g.t, f0 = CB.stats.fx.tethers; let k = 0; while (!(pd.silencer === m) && D.g.t - t0 < 12 && k < 600) { me.hp = D.ST.hp; m.cd = 0; await fr(); k++; }
    for (let i = 0; i < 12; i++) { me.hp = D.ST.hp; await fr(); }
    return { pads: pads.length, silenced: pd.silencer === m, mode: m.mode, tethers: CB.stats.fx.tethers - f0, hush: CB.stats.hush, folded: CB.stats.fx.folded, passes: CB.stats.fx.passes, active: CB.active(), fxOn: CB.fxOn() }; });
  console.log(JSON.stringify(r));
  ok(r.silenced && r.mode === 'hush', `the moth settles on the pad and hushes it (${r.mode})`);
  ok(r.tethers > 0 && r.hush > 0, `its tether and wing shade are laid on the GPU (${r.tethers} tether quads, ${r.hush} pad hushed, folded ${r.folded}, own passes ${r.passes})`);
  await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg; D.banners.length = 0; P.arc.paused = true; for (let i = 0; i < 4; i++) await new Promise(r => requestAnimationFrame(r)); });
  const url = await page.evaluate(() => document.getElementById('arcCanvas').toDataURL('image/png')); fs.writeFileSync(path.join(OUT, 'after', 'after-hush-d' + DPR + '-s1.png'), Buffer.from(url.split(',')[1], 'base64'));
  const r2 = await page.evaluate(async () => { const P = window.__pp, D = P.arc.game._dbg, fr = () => new Promise(r => requestAnimationFrame(r)); P.arc.paused = false; const m = D.mons.find(q => q.type === 'hushmoth' && q.silPad && !q.dead); if (m) D.X.hitMon(m, 1, { flat: true }); for (let i = 0; i < 20; i++) { D.me.hp = D.ST.hp; await fr(); } return { freed: !m || !m.silPad }; });
  ok(r2.freed, 'struck, the moth lets the pad go');
  await page.evaluate(() => window.__pp.closeArcade(true)); await page.waitForTimeout(500);
  const after = await page.evaluate(() => ({ bufs: window.CHO_BROOD.gpuBuffers, mem: window.CHO_BROOD.mem().n }));
  ok(after.bufs === 0 && after.mem === 0, `GPU buffers ${after.bufs} and pictures ${after.mem} after leaving`);
  ok(errors.length === 0, 'no page errors ' + JSON.stringify(errors.slice(0, 4)));
  console.log(fails ? fails + ' failed' : 'all passed'); await browser.close(); process.exit(fails ? 1 : 0);
})();
