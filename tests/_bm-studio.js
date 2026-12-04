// (v478 BM) Rift 09's brood studio: each monster's 2D drawing (the design reference) beside its GPU model (BAS_BROOD, 20zt5) in its
// modes (idle, attack, hit, death frames; the scarab's slab turned to several gazes), facing right and left, on its land's floor colour;
// with a check that no picture is cut at its sprite's edge. Before BAS_BROOD exists it renders the 2D drawings alone.
// usage: HTML=<test page> node tests/_bm-studio.js [out dir shots/v478-BM/studio] [types all] [rpx 70] [land cloister]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(__dirname, '..', process.argv[2] || 'shots/v478-BM/studio'); fs.mkdirSync(OUT, { recursive: true });
  const ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, RPX = +(process.argv[4] || 70), LANDQ = process.argv[5] || '';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && !/Failed to load resource/.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
  await page.addInitScript(() => { window.__BAS_GL = 1; window.__BAS_GLHQ = 1; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-bm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  const info = await page.evaluate(() => ({ gpu: !!window.BAS_BROOD, types: ['calciteleech', 'witnessscarab', 'brokensentinel'] }));
  const MODES = { calciteleech: ['', 'block', 'hit', 'die:1', 'die:3'], witnessscarab: ['g2', 'g0', 'g6', 'g4', 'g3', 'h2', 'die:1', 'die:3'], brokensentinel: ['', 'lock', 'dash', 'hit', 'die:1', 'die:3'] };
  const MODES2D = { calciteleech: ['', 'block'], witnessscarab: ['g2', 'g6'], brokensentinel: ['', 'lock', 'dash'] };
  if (info.gpu) lg('compile ' + await page.evaluate(() => { const S = window.BAS_BROOD, { DunArt, MON } = S.env(); S.bio = 'cloister'; const t = performance.now(); DunArt.monSprite('calciteleech', 20, 0.1, MON.calciteleech.color, '', false); DunArt.monCache.clear(); return Math.round(performance.now() - t); }) + 'ms');
  for (const t of info.types) { if (ONLY && !ONLY.includes(t)) continue;
    const r = await page.evaluate(async ([t, RPX, MODES, MODES2D, gpu, LANDQ]) => { const P = window.__pp, { DunArt, MON, BIOMES } = P, S = window.BAS_BROOD, D = S && S.DEF[t], col = MON[t].color;
      const land = LANDQ || 'cloister', B = BIOMES[land];
      const rp = RPX, ext = 2.5, cell = Math.round(rp * ext * 2) / 2 * 1.0, modes = gpu ? MODES[t] : MODES2D[t], nf = 4, faced = D && D.faced;
      const ncol = (gpu ? MODES2D[t].length : 0) + modes.length * (gpu && faced ? 2 : 1), W = Math.max(cell * ncol + 20, 400), H = cell + 40;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      const fl = Array.isArray(B.floor) ? B.floor : ['#B8B09A', '#A8A08A']; c.fillStyle = fl[0]; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 40) for (let x = (y / 40 % 2) * 40; x < W; x += 80) { c.fillStyle = fl[1] || fl[0]; c.fillRect(x, y, 40, 40); }
      c.font = 'bold 13px sans-serif'; c.fillStyle = land === 'sanctuary' ? '#FFFFFF' : '#1A1A22';
      const cutOf = s => { const g = s.cv.getContext('2d'), w = s.cv.width, h = s.cv.height, e = [g.getImageData(0, 0, w, 1), g.getImageData(0, h - 1, w, 1), g.getImageData(0, 0, 1, h), g.getImageData(w - 1, 0, 1, h)]; let mx = 0; for (const d of e) for (let i = 3; i < d.data.length; i += 4) mx = Math.max(mx, d.data[i]); return mx; };
      let i = 0, cut = 0, n = 0; const ms = [];
      const put = (s, label) => { const x = 10 + cell * (i + 0.5), y = 30 + cell * 0.55; c.drawImage(s.cv, x - s.half, y - s.half); c.fillText(label, x - cell * 0.45, 20); i++; };
      window.__BAS_GL = 0; if (S) S.bio = land; DunArt.monCache.clear();
      for (const md of MODES2D[t]) put(DunArt.monSprite(t, rp, 0.5 / 4, col, md, false), '2D ' + (md || 'idle'));
      if (gpu) { DunArt.monCache.clear(); window.__BAS_GL = 1; S.bio = land;
        for (const mq of modes) { const [md, fr] = mq.split(':'); for (const lf of faced ? [false, true] : [false]) { const tb = performance.now(), s = DunArt.monSprite(t, rp, ((+fr || 0) + 0.5) / nf, col, lf ? md + '<' : md, false); ms.push(Math.round(performance.now() - tb)); n++; cut = Math.max(cut, cutOf(s)); put(s, (md || 'idle') + (fr ? ' f' + fr : '') + (lf ? ' L' : '')); await new Promise(r => setTimeout(r, 0)); } } }
      return { url: cv.toDataURL('image/png'), land, n, ms, cutAlpha: cut, over: S ? S.stats.over[t] : null }; }, [t, RPX, MODES, MODES2D, info.gpu, LANDQ]);
    fs.writeFileSync(path.join(OUT, `studio-${t}${LANDQ ? '-' + LANDQ : ''}${info.gpu ? '' : '-2d'}.png`), Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; lg(t + ' ' + JSON.stringify(r));
  }
  if (info.gpu) lg('stats ' + JSON.stringify(await page.evaluate(() => { const s = window.BAS_BROOD.stats; return { models: s.models.map(m => m.name + ':' + m.tris + 't/' + m.meshMs + 'ms/' + m.passMs + 'ms'), baked: s.baked, over: s.over, mem: window.BAS_BROOD.mem() }; })));
  lg('errors ' + JSON.stringify(errors.slice(0, 6)));
  await browser.close();
})();
