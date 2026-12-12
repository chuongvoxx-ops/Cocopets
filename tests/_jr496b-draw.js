// (v496b) Jörmungandr draw-every-frame regression: summon, powers and Drowned World drawn each frame (GL model on/off, anchors withheld).
// usage: HTML=test.html node tests/_jr496b-draw.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const ONLY = process.argv[2] ? process.argv[2].split(',') : null, want = n => !ONLY || ONLY.includes(n), GL = !!process.env.GL;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: [...(process.env.NOWEBGL ? ['--disable-3d-apis', '--disable-webgl'] : []), '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Jorm|GFX|GLM|shader/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 300)); });
  await page.addInitScript(gl => { window.__NG_GL = gl ? 1 : 0; window.__JM_GL = gl ? 1 : 0; let sd = 424242; window.__seed = v => { sd = v; }; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; }, GL);
  await page.goto('file://' + path.resolve(process.env.HTML || 'test-ja.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { window.__seed(424242); const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.god = false; P.st.energy = 100; P.st.dun.best = 99; P.ANIMA_ORDER.forEach(a => P.st.animas.have[a] = 3); P.st.animas.eq = 'aquarius'; P.st.animas.res = null; });
  await page.evaluate(() => { window.__seed(5151); window.__pp.dun.startDungeon(3, 5); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 60000 });
  await page.evaluate(() => { window.__seed(6161); window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 60000 });
  const setup = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, AN = D.AN; cancelAnimationFrame(P.arc.raf); window.__seed(7171); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 60; k++) G.update(1 / 60);
    if (!AN.kit) return 'no kit'; AN.kit.main.id = 'aquarius'; AN.kit.main.k = 3; AN.kit.res = null; AN.kit.resonance = null; if (!AN.jr) return 'no module';
    D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null;
    for (let k = 0; k < 6000 && !best; k++) { const sx = me.x + (Math.random() - 0.5) * 50, sy = me.y + (Math.random() - 0.5) * 50; let ok = true; for (let dx = -6; dx <= 7 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 3; me.y = best.y + 1.5; }
    const LAY = [[4.2, -0.4], [4.9, 0.3], [4.4, 0.9], [5.3, -0.6], [3.8, 0.4], [2.2, -2.4], [6.6, 2.0], [1.6, 2.2]];
    const mons = D.mons.filter(m => !m.boss).slice(0, 8); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    const place = (L) => mons.forEach((m, i) => { const q = (L || LAY)[i]; Object.assign(m, q ? { dead: false, x: me.x + q[0], y: me.y + q[1], hx: me.x + q[0], hy: me.y + q[1] } : { dead: true, x: me.x + 300, y: me.y + 300, hx: null }, { hp: 1e7, maxhp: 1e7, still: false, spd: 0, atkCd: 99, dmg: 0, aggro: true, boss: false, kbx: 0, kby: 0 }); });
    place(); me.hp = D.ST.hp; Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [] });
    const B = window.__JA = { G, D, P, AN, me, mons, place, LAY, hold: true, keepHp: true };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (let i = D.zones.length - 1; i >= 0; i--) if (D.zones[i].own === 'enemy') D.zones.splice(i, 1); for (const m of D.mons) m.atkCd = 99; if (B.keepHp) me.hp = D.ST.hp; D.g.normalT = 99; D.g.cdS = D.g.cdS2 = D.g.cdS3 = D.g.cdU = 99; G.update(h); if (B.hold) for (const m of mons) if (m.hx != null) { m.x = m.hx; m.y = m.hy; m.kbx = m.kby = 0; } } };
    B.dmg = () => mons.reduce((s, m) => s + (1e7 - Math.max(0, m.hp)), 0);
    return { summon: AN.summon(), atk: D.ST.atk, place: !!best };
  });
  console.log('setup', JSON.stringify(setup)); if (!setup || !setup.summon) { console.log(errors); await browser.close(); process.exit(1); }
  // (v496b) draw every frame through the summon, every power and Drowned World, with the GPU model on and off, and with the model's
  // anchors withheld (the estimate path), and report anything thrown. The older tests stepped G.update only, or swallowed draw errors.
  const res = await page.evaluate(() => {
    const { G, P, D, AN, step } = window.__JA, cx = P.arc.ctx || document.getElementById('arcCanvas').getContext('2d'), thrown = [];
    const run = (sec, jm, strip) => { const n = Math.round(sec * 3); for (let k = 0; k < n; k++) { step(1 / 3); window.__NG_GL = jm; window.__JM_GL = jm;
      if (strip && AN.jr) for (const a of (AN.S.list || [])) a.jmOut = null; try { G.draw(cx); } catch (e) { if (thrown.length < 8) thrown.push((jm ? 'gl ' : '2d ') + (strip ? 'est ' : '') + e.message + ' ' + String(e.stack || '').split('\n')[1]); } } };
    const cyc = (jm, strip) => { AN.stop(); Object.assign(AN.S, { used: false, gauge: 1, resDone: false, list: [], fx: [], cine: null }); D.g.zoomP = 1; window.__JA.place(); AN.summon(); run(36, jm, strip); run(16, jm, strip); };
    cyc(0, false); cyc(0, true); if (window.__GLCYC) cyc(1, true);
    return thrown; });
  console.log(JSON.stringify(res, null, 1)); console.log('page errors', errors.length, errors.slice(0, 4));
  console.log(res.length || errors.length ? 'FAIL' : 'PASS'); await browser.close(); process.exit(res.length || errors.length ? 1 : 0);
})();
