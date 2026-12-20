// (v606 AK) the Anklets drawn on the GPU in a real battle, captured by stepping the game clock in ONE page (the shaders are built once):
// the rings (20b5c ANK_GL), the hoop, the comet, the blasts and the beams (AK-FX kinds 1320..1335 on the FGFX painter). Scenarios: Nezha's
// Wheels and Asteria, each with a Thunder (spark) and a Light (candy) normal, the full eight-hit sequence (FPS frames a game second, a
// crop round the pet), then a close-up of the hoop crossing. Prints which renderers drew (ANK_GL draws, FGFX usable) and errors.
// usage: HTML=test.html OUT=/abs/dir [FPS=12] [DPR=2] [ONLY=AN10-spark,...] node tests/_anklets-gpu-shots.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/akgpu', FPS = +(process.env.FPS || 12), DPR = +(process.env.DPR || 2), ONLY = (process.env.ONLY || '').split(',').filter(Boolean);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: DPR, hasTouch: true });
  page.setDefaultTimeout(600000);
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/Anklets GL|Nidhogg GFX|weapon/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 1; window.__NG_GL = 1; window.__AK_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  const t0 = Date.now();
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 600000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); P.st.unlockAll = true; P.st.dun.best = 99; P.st.energy = 100; P.st.dun.god = true; const W = window.WEAPONS; W.RNG.f = null; ['AN10', 'AN09'].forEach(id => { const w = W.newW(W.BY_ID[id], 'test'); w.m = 'edge'; w.k = 10; W.bank([w]); }); W.equip(P.st, P.st.weps.find(w => w.d === 'AN10').u); P.openMap(); });
  await page.evaluate(() => window.__pp.dun.startDungeon(3, 5));
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000 });
  await page.evaluate(() => window.__pp.beginPlay());
  await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  console.log('ready after', Math.round((Date.now() - t0) / 1000), 's');
  const setup = await page.evaluate(() => {
    const P = window.__pp, G = P.arc.game, D = G._dbg, me = D.me, WE = D.WEAP; cancelAnimationFrame(P.arc.raf); P.arc.open = false; P.arc.paused = false;
    for (let k = 0; k < 30; k++) G.update(1 / 30); D.SKIP.fog = true; D.g.intro = 0;
    const W = (x, y) => D.walkAt(Math.floor(x), Math.floor(y)) && !D.blocked(x, y, 0.5, 0); let best = null, seed = 7; const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647);
    for (let k = 0; k < 8000 && !best; k++) { const sx = me.x + (rnd() - 0.5) * 50, sy = me.y + (rnd() - 0.5) * 50; let ok = true; for (let dx = -6; dx <= 9 && ok; dx++) for (let dy = -4; dy <= 4 && ok; dy++) if (!W(sx + dx, sy + dy)) ok = false; if (ok) best = { x: sx, y: sy }; }
    if (best) { me.x = best.x - 2.5; me.y = best.y; }
    const home = { x: me.x, y: me.y }, LAY = [[3.2, 0], [3.7, -0.6], [3.6, 0.65], [4.3, 0.1], [2.8, 0.9], [4.9, -0.3]];
    const mons = D.mons.filter(m => !m.boss).slice(0, LAY.length); D.mons.filter(m => !mons.includes(m)).forEach(m => Object.assign(m, { dead: true, x: me.x + 300, y: me.y + 300 }));
    mons.forEach((m, i) => Object.assign(m, { dead: false, x: me.x + LAY[i][0], y: me.y + LAY[i][1], _ax: me.x + LAY[i][0], _ay: me.y + LAY[i][1], hp: 1e7, maxhp: 1e7, still: true, spd: 0, atkCd: 99, aggro: true }));
    const B = window.__WB = { G, D, P, WE, me, mons, home, N: 0, n0: WE.S.stats.normals };
    B.step = (sec, h) => { h = h || 1 / 60; const n = Math.round(sec / h); for (let k = 0; k < n; k++) { D.eshots.length = 0; for (const m of D.mons) m.atkCd = 99; me.hp = D.ST.hp; mons.forEach(m => { if (!m.dead) { m.x = m._ax; m.y = m._ay; m.kbx = m.kby = 0; } }); if (WE.S.stats.normals - B.n0 < B.N) { D.g.tapBuf = 0.35; D.g.tapAim = null; } G.update(h); } };
    B.scenario = (wid, el) => { const W2 = window.WEAPONS, w = P.st.weps.find(x => x.d === wid); W2.equip(P.st, w.u); D.setKit('normal', Object.assign({}, D.KITR.normal, { el })); me.x = home.x; me.y = home.y; B.step(2.2); B.n0 = WE.S.stats.normals; B.N = 8; return { wep: WE.S.d && WE.S.d.id, el: D.KITR.normal.el, k: WE.S.k }; };
    B.draw = () => { const cv = document.getElementById('arcCanvas'), cx = P.arc.ctx || cv.getContext('2d'); P.arc.open = true; G.draw(cx); const rc = cv.getBoundingClientRect(); return { x: rc.left, y: rc.top, w: rc.width, h: rc.height }; };
    return { place: !!best, wep: WE.S.d && WE.S.d.id, akgl: self.ANK_GL.usable(), fg: self.NIDHOGG_MOVES.FGFX.usable(), wpgl: self.WEAPON_GL.usable() };
  });
  console.log('setup', JSON.stringify(setup));
  const scen = [['AN10', 'spark'], ['AN10', 'candy'], ['AN09', 'spark'], ['AN09', 'candy']].filter(([w, e]) => !ONLY.length || ONLY.includes(w + '-' + e));
  const res = {};
  for (const [w, el] of scen) {
    const tag = `${w}-${el === 'spark' ? 'thunder' : el === 'candy' ? 'light' : el}`, dir = path.join(OUT, tag); fs.mkdirSync(dir, { recursive: true });
    const s0 = await page.evaluate(([w, el]) => window.__WB.scenario(w, el), [w, el]); const tS = Date.now(); let f = 0;
    for (; f * (1 / FPS) < 8 * 0.5 + 1.2; f++) {
      const box = await page.evaluate(dt => { const B = window.__WB; B.step(dt); return B.draw(); }, f === 0 ? 0.0001 : 1 / FPS);
      await page.screenshot({ path: path.join(dir, `f-${String(f).padStart(4, '0')}.png`), clip: { x: Math.max(0, box.x + box.w / 2 - 190), y: Math.max(0, box.y + box.h / 2 - 200), width: 380, height: 320 }, timeout: 600000 });
    }
    res[tag] = await page.evaluate(() => { const { WE, n0 } = window.__WB, L = WE.S.log || []; return { normals: WE.S.stats.normals - n0, akgl: self.ANK_GL.stats.draws, fgfx: self.NIDHOGG_MOVES.FGFX.usable() }; });
    console.log(tag, JSON.stringify(s0), JSON.stringify(res[tag]), f, 'frames', Math.round((Date.now() - tS) / 1000), 's');
  }
  if (!ONLY.length || ONLY.includes('hoop')) {   // the hoop crossing, close up: Nezha's Wheels, Thunder, 30 frames a game second round hit 8
    const dir = path.join(OUT, 'hoop-closeup'); fs.mkdirSync(dir, { recursive: true });
    await page.evaluate(() => { const B = window.__WB; B.scenario('AN10', 'spark'); B.N = 8; });
    await page.evaluate(() => { const B = window.__WB; let g = 0; while (B.WE.S.k !== 7 && g++ < 2000) B.step(1 / 60); g = 0; while (B.WE.S.k !== 0 && g++ < 2000) B.step(1 / 60); });   // (to the eighth normal's commit)
    let f = 0; for (; f < 34; f++) { const box = await page.evaluate(dt => { const B = window.__WB; B.step(dt); return B.draw(); }, 1 / 30);
      await page.screenshot({ path: path.join(dir, `f-${String(f).padStart(4, '0')}.png`), clip: { x: Math.max(0, box.x + box.w / 2 - 120), y: Math.max(0, box.y + box.h / 2 - 140), width: 240, height: 200 }, timeout: 600000 }); }
    console.log('hoop-closeup', f, 'frames');
  }
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 8))); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
