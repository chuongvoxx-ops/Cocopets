// (v484 XM) Rift 12's brood studio: each species' GPU model (CATH_BROOD, 20zzk5) in its modes (idle frames, attack poses, hit, death
// frames) on a land's floor colour, baked straight through CATH_BROOD.bake (so it runs before the rules' skeleton is in the tree too),
// with a check that no picture is cut at its sprite's edge; and one sheet of the five beside each other at their true relative sizes.
// usage: HTML=<test page> node tests/_xm-studio.js [out dir shots/v484-XM/studio] [types all] [rpx 80] [land coffincity]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots/v484-XM/studio')); fs.mkdirSync(OUT, { recursive: true });
  const ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, RPX = +(process.argv[4] || 80), LAND = process.argv[5] || 'coffincity';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/Failed to load resource|GPU stall|willReadFrequently/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  await page.addInitScript(() => { window.__CATH_GL = 1; window.__CATH_GLHQ = 1; window.__NG_GL = 1; window.__CATH_NOBUDGET = 1; });
  await page.goto('file://' + path.resolve(process.env.HTML || path.join(__dirname, '..', 'test-xm.html')));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  if (!await page.evaluate(() => !!window.CATH_BROOD)) { lg('no CATH_BROOD: ' + JSON.stringify(errors.slice(0, 4))); await browser.close(); process.exit(1); }
  // (a software rasteriser on a loaded machine compiles for a while and can lose its context after: wait until a picture really bakes)
  const ready = await page.evaluate(async land => { const S = window.CATH_BROOD; S.bio = land; for (let i = 0; i < 240; i++) { const cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); c.translate(32, 32); let ok = false; try { ok = S.bake(c, 'paradoxmite', 12, 0.1, { mode: '', color: '#E5DFC9' }); } catch (e) { return 'threw ' + e.message; } if (ok) return i; await new Promise(r => setTimeout(r, 5000)); } return -1; }, LAND);
  lg('gl ready after ' + ready + ' waits; why ' + JSON.stringify(await page.evaluate(() => { const w = window.CATH_BROOD.why; return { nogl: w.nogl, fails: w.fails, glmOk: w.glmOk }; })));
  const MODES = { paradoxmite: ['', ':3', 'aim', 'aim:3', 'leap', 'land', 'hit', 'die:1', 'die:3'], choirlessmouth: ['', ':2', 'gulp', 'full', 'full:3', 'spit', 'hit', 'die:1', 'die:3'], worldleech: ['', ':1', ':3', 'tether', 'tether:4', 'hit', 'die:1', 'die:3'],
    unbornpilgrim: ['', ':3', 'c1', 'c2', 'c3', 'c4', 'shut', 'pulse', 'hit', 'die:1', 'die:3'], coffinrunner: ['', ':2', 'aim', 'charge', 'charge:2', 'open', 'hit', 'die:1', 'die:3'] };
  const FLOOR = { coffincity: ['#15111F', '#1B1628'], orrery: ['#D9D2BB', '#CFC7AF'], funeral: ['#241B30', '#2A2038'], art: ['#4A2A3C', '#4A2A3C'] };
  const types = Object.keys(MODES).filter(t => !ONLY || ONLY.includes(t));
  for (const t of types) {
    const r = await page.evaluate(async ([t, RPX, modes, land, fl]) => { const S = window.CATH_BROOD, D = S.DEF[t]; S.bio = land === 'art' ? 'coffincity' : land;
      const half = Math.ceil(RPX * D.ext + 3), cell = half * 2, NC = Math.min(modes.length, 5), NR = Math.ceil(modes.length / NC), W = cell * NC + 20, H = (cell + 26) * NR + 8, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.fillStyle = fl[0]; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 40) for (let x = (y / 40 % 2) * 40; x < W; x += 80) { c.fillStyle = fl[1]; c.fillRect(x, y, 40, 40); }
      c.font = 'bold 13px sans-serif'; let cut = 0, n = 0; const ms = [], nf = D.nf || 4;
      for (let i = 0; i < modes.length; i++) { const [md, fr] = modes[i].split(':'), f = +fr || 0, ph = md === 'die' ? (f + 0.5) / 4 : (f + 0.5) / nf, sp = document.createElement('canvas'); sp.width = sp.height = cell; const g = sp.getContext('2d'); g.translate(half, half);
        const tb = performance.now(); let ok = false; for (let k = 0; k < 40 && !ok; k++) { ok = S.bake(g, t, RPX, ph, { mode: md, color: '#E5DFC9' }); if (!ok) await new Promise(r => setTimeout(r, 3000)); } ms.push(Math.round(performance.now() - tb)); if (ok) n++;
        g.setTransform(1, 0, 0, 1, 0, 0); for (const d of [g.getImageData(0, 0, cell, 1), g.getImageData(0, cell - 1, cell, 1), g.getImageData(0, 0, 1, cell), g.getImageData(cell - 1, 0, 1, cell)]) for (let q = 3; q < d.data.length; q += 4) cut = Math.max(cut, d.data[q]);
        const cx = 10 + cell * (i % NC), cy = 26 + (cell + 26) * Math.floor(i / NC); c.drawImage(sp, cx, cy); c.fillStyle = land === 'orrery' ? '#1A1A22' : '#FFFFFF'; c.fillText((md || 'idle') + (fr ? ' f' + fr : ''), cx + 4, cy - 8); await new Promise(r => setTimeout(r, 0)); }
      return { url: cv.toDataURL('image/png'), n, of: modes.length, ms, cutAlpha: cut, over: S.stats.over[t] }; }, [t, RPX, MODES[t], LAND, FLOOR[LAND] || FLOOR.coffincity]);
    fs.writeFileSync(path.join(OUT, `studio-${t}${LAND === 'coffincity' ? '' : '-' + LAND}.png`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; lg(t + ' ' + JSON.stringify(r)); }
  // the five beside each other at their relative sizes (the rules' radii), idle and each one's telling pose, on the concept sheet's plum
  if (!ONLY) { const r = await page.evaluate(async ([RPX, fl]) => { const S = window.CATH_BROOD; S.bio = 'coffincity'; const MON = (S.env().MON) || {};
      const R0 = { paradoxmite: 0.42, choirlessmouth: 0.7, worldleech: 0.5, unbornpilgrim: 0.55, coffinrunner: 0.85 }, TELL = { paradoxmite: 'aim', choirlessmouth: 'gulp', worldleech: 'tether', unbornpilgrim: 'shut', coffinrunner: 'open' };
      const NAME = { paradoxmite: 'Paradox Mite', choirlessmouth: 'Choirless Mouth', worldleech: 'World Leech', unbornpilgrim: 'Unborn Pilgrim', coffinrunner: 'Coffin Runner' };
      const K = RPX / 0.5, W = 1500, H = 900, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = fl[0]; c.fillRect(0, 0, W, H);
      const put = async (t, x, y, md, ph) => { const D = S.DEF[t], r = ((MON[t] && MON[t].r) || R0[t]) * K, half = Math.ceil(r * D.ext + 3), sp = document.createElement('canvas'); sp.width = sp.height = half * 2; const g = sp.getContext('2d'); g.translate(half, half);
        let ok = false; for (let k = 0; k < 40 && !ok; k++) { ok = S.bake(g, t, r, ph, { mode: md, color: '#E5DFC9' }); if (!ok) await new Promise(q => setTimeout(q, 3000)); } c.drawImage(sp, x - half, y - half); return r; };
      c.textAlign = 'center'; c.fillStyle = '#F1E7D2';
      const lay = [['paradoxmite', 250, 210], ['choirlessmouth', 760, 230], ['worldleech', 300, 520], ['unbornpilgrim', 800, 500], ['coffinrunner', 520, 760]];
      for (const [t, x, y] of lay) { await put(t, x, y, '', 0.1); c.font = '600 26px Georgia, serif'; c.fillText(NAME[t], x, y + (t === 'coffinrunner' ? 120 : t === 'choirlessmouth' ? 130 : 125)); }
      c.font = '600 18px Georgia, serif'; let i = 0; for (const [t] of lay) { const x = 1230, y = 100 + i * 172; await put(t, x, y, TELL[t], 0.6); c.fillText(TELL[t], x + 190, y + 6); i++; }
      return { url: cv.toDataURL('image/png'), r: Object.keys(R0).map(t => (MON[t] && MON[t].r) || R0[t]) }; }, [RPX, FLOOR.art]);
    fs.writeFileSync(path.join(OUT, 'studio-five.png'), Buffer.from(r.url.split(',')[1], 'base64')); lg('five ' + JSON.stringify(r.r)); }
  lg('stats ' + JSON.stringify(await page.evaluate(() => { const s = window.CATH_BROOD.stats; return { models: s.models.map(m => m.name + ':' + m.tris + 't/' + m.meshMs + 'ms/' + m.passMs + 'ms'), baked: s.baked, over: s.over }; })));
  lg('errors ' + JSON.stringify(errors.slice(0, 6)));
  await browser.close();
})();
