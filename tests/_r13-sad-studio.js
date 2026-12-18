// (v575 RS) Rift 13's Sadness brood studio: each species' GPU model (R13_SAD_BROOD, 20zzm8) in its modes, baked straight through
// R13_SAD_BROOD.bake on the wet setts' colour, with a check that no picture is cut at its sprite's edge; and one sheet of the four
// at their true relative sizes (on the concept sheet's cream, and on the night floor).
// usage: HTML=<test page> node tests/_r13-sad-studio.js [out dir] [types all] [rpx 70]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(process.argv[2] || path.join(__dirname, '..', 'shots/v575-RS/studio')); fs.mkdirSync(OUT, { recursive: true });
  const ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, RPX = +(process.argv[4] || 70);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/Failed to load resource|GPU stall|willReadFrequently/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  await page.addInitScript(() => { window.__R13_GL = 1; window.__R13_GLHQ = 1; window.__R13_NOBUDGET = 1; });
  await page.goto('file://' + path.resolve(process.env.HTML));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  if (!await page.evaluate(() => !!window.R13_SAD_BROOD)) { lg('no R13_SAD_BROOD: ' + JSON.stringify(errors.slice(0, 4))); await browser.close(); process.exit(1); }
  const MODES = { rainling: ['', ':2', 'aim', 'aim:1', 'splash', 'splash:2'], ferryman: ['', ':2', 'aim', 'row', 'row:2', 'drift', '<', 'row<:1'], veilheron: ['', ':2', 'aim', 'aim:2', 'fold', '<'], memkeeper: ['', ':2', 'aim', 'open', 'open:2', '<'] };
  const types = Object.keys(MODES).filter(t => !ONLY || ONLY.includes(t));
  for (const t of types) {
    const r = await page.evaluate(async ([t, RPX, modes]) => { const S = window.R13_SAD_BROOD, D = S.DEF[t]; S.bio = 'r13sad';
      const half = Math.ceil(RPX * D.ext + 3), cell = half * 2, NC = Math.min(modes.length, 4), NR = Math.ceil(modes.length / NC), W = cell * NC + 20, H = (cell + 26) * NR + 8, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.fillStyle = '#4E5668'; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 40) for (let x = (y / 40 % 2) * 40; x < W; x += 80) { c.fillStyle = '#485062'; c.fillRect(x, y, 40, 40); }
      c.font = 'bold 13px sans-serif'; let cut = 0, n = 0; const ms = [], nf = D.nf || 4;
      for (let i = 0; i < modes.length; i++) { const [md, fr] = modes[i].split(':'), f = +fr || 0, ph = (f + 0.5) / nf, sp = document.createElement('canvas'); sp.width = sp.height = cell; const g = sp.getContext('2d'); g.translate(half, half);
        const tb = performance.now(); let ok = false; for (let k = 0; k < 40 && !ok; k++) { ok = S.bake(g, t, RPX, ph, { mode: md, color: '#000' }); if (!ok) await new Promise(r => setTimeout(r, 3000)); } ms.push(Math.round(performance.now() - tb)); if (ok) n++;
        g.setTransform(1, 0, 0, 1, 0, 0); for (const d of [g.getImageData(0, 0, cell, 1), g.getImageData(0, cell - 1, cell, 1), g.getImageData(0, 0, 1, cell), g.getImageData(cell - 1, 0, 1, cell)]) for (let q = 3; q < d.data.length; q += 4) cut = Math.max(cut, d.data[q]);
        const cx = 10 + cell * (i % NC), cy = 26 + (cell + 26) * Math.floor(i / NC); c.drawImage(sp, cx, cy); c.fillStyle = '#FFFFFF'; c.fillText((md || 'idle') + (fr ? ' f' + fr : ''), cx + 4, cy - 8); }
      return { url: cv.toDataURL('image/png'), n, of: modes.length, ms, cutAlpha: cut, over: S.stats.over[t] }; }, [t, RPX, MODES[t]]);
    fs.writeFileSync(path.join(OUT, `studio-${t}.png`), Buffer.from(r.url.split(',')[1], 'base64')); delete r.url; lg(t + ' ' + JSON.stringify(r)); }
  if (!ONLY) for (const [bg, nm] of [['#F2E8DA', 'studio-four.png'], ['#3A4256', 'studio-four-night.png']]) { const r = await page.evaluate(async ([RPX, bg]) => { const S = window.R13_SAD_BROOD; S.bio = 'r13sad';
      const R0 = { rainling: 0.45, ferryman: 0.7, veilheron: 0.62, memkeeper: 0.72 }, K = RPX / 0.5, W = 1500, H = 640, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      c.fillStyle = bg; c.fillRect(0, 0, W, H);
      const put = async (t, x, y, md, ph) => { const D = S.DEF[t], r = R0[t] * K, half = Math.ceil(r * D.ext + 3), sp = document.createElement('canvas'); sp.width = sp.height = half * 2; const g = sp.getContext('2d'); g.translate(half, half);
        let ok = false; for (let k = 0; k < 40 && !ok; k++) { ok = S.bake(g, t, r, ph, { mode: md, color: '#000' }); if (!ok) await new Promise(q => setTimeout(q, 3000)); } c.drawImage(sp, x - half, y - half); };
      await put('rainling', 170, 420, '', 0.1); await put('ferryman', 520, 400, '', 0.1); await put('veilheron', 900, 380, 'aim', 0.1); await put('memkeeper', 1270, 390, '', 0.1);
      return { url: cv.toDataURL('image/png') }; }, [RPX, bg]);
    fs.writeFileSync(path.join(OUT, nm), Buffer.from(r.url.split(',')[1], 'base64')); }
  lg('stats ' + JSON.stringify(await page.evaluate(() => { const s = window.R13_SAD_BROOD.stats; return { models: s.models.map(m => m.name + ':' + m.tris + 't/' + m.meshMs + 'ms/' + m.passMs + 'ms'), baked: s.baked, over: s.over }; })));
  lg('errors ' + JSON.stringify(errors.slice(0, 6)));
  await browser.close();
})();
