// (v482 KM) Rift 11's brood studio: each monster's 2D drawing (the design reference) beside its GPU model (CHO_BROOD, 20zy5) in its
// modes (idle, attack, hit, death frames), on its land's floor colour; with a check that no picture is cut at its sprite's edge. Before CHO_BROOD exists it
// renders the 2D drawings alone.
// usage: HTML=<test page> node tests/_km-studio.js [out dir shots/v482-KM/studio] [types all] [rpx 70] [land]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(__dirname, '..', process.argv[2] || 'shots/v482-KM/studio'); fs.mkdirSync(OUT, { recursive: true });
  const ONLY = process.argv[3] && process.argv[3] !== 'all' ? process.argv[3].split(',') : null, RPX = +(process.argv[4] || 70), LANDQ = process.argv[5] || '';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s), errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if ((m.type() === "warning" || m.type() === "error") && !/Failed to load resource|GPU stall|willReadFrequently/.test(m.text())) errors.push('console: ' + m.text().slice(0, 600)); });
  await page.addInitScript(() => { window.__CHO_GL = 1; window.__CHO_GLHQ = 1; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-km.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  const info = await page.evaluate(() => ({ gpu: !!window.CHO_BROOD, types: ['bellmite', 'pipeeel', 'hushmoth'] }));
  const LAND = { bellmite: 'scorehall', pipeeel: 'breathworks', hushmoth: 'resonance' };
  const MODES = { bellmite: ['', ':2', 'w1', 'w2', 'w4', 'ring', 'hit', 'die:1', 'die:3'], pipeeel: ['', ':3', 'l1', 'l2', 'l3', 'fire', 'hit', 'die:1', 'die:3'], hushmoth: ['', ':3', 'hush', 'hit', 'die:1', 'die:3'] };
  const MODES2D = { bellmite: ['', 'w4', 'ring'], pipeeel: ['', 'l2', 'fire'], hushmoth: ['', 'hush'] };
  if (info.gpu) lg('compile ' + await page.evaluate(() => { const S = window.CHO_BROOD, { DunArt, MON } = S.env(); S.bio = 'scorehall'; const t = performance.now(); DunArt.monSprite('bellmite', 20, 0.1, MON.bellmite.color, '', false); DunArt.monCache.clear(); return Math.round(performance.now() - t); }) + 'ms');
  // (a software rasteriser on a loaded machine can lose its GPU context after the long first compile: wait until a picture really bakes)
  const ensureGL = () => page.evaluate(async () => { const S = window.CHO_BROOD; if (!S || !S.env) return -2; const E = S.env(); for (let i = 0; i < 200; i++) { if (E.GLM && E.GLM.ok()) { const b0 = S.stats.baked, k = 'bellmite|23|0|' + E.MON.bellmite.color + '|'; E.DunArt.monCache.delete(k); E.DunArt.monSprite('bellmite', 23, 0.05, E.MON.bellmite.color, '', false); if (S.stats.baked > b0) return i; } await new Promise(r => setTimeout(r, 15000)); } return -1; });
  for (const t of info.types) { if (ONLY && !ONLY.includes(t)) continue;
    if (info.gpu) lg('gl ready after ' + await ensureGL() + ' waits');
    const r = await page.evaluate(async ([t, RPX, MODES, MODES2D, gpu, land]) => { const P = window.__pp, { DunArt, MON, BIOMES } = P, S = window.CHO_BROOD, D = S && S.DEF[t], col0 = MON[t].color;
      const B = BIOMES[land];
      const rp = RPX, ext = 2.4, cell = Math.round(rp * ext * 2) / 2 * 1.0, modes = gpu ? MODES[t] : MODES2D[t], faced = D && D.faced, nf = (D && D.nf) || 4;
      const ncol = (gpu ? MODES2D[t].length : 0) + modes.length * (gpu && faced ? 2 : 1), W = Math.max(cell * ncol + 20, 400), H = cell + 40;
      const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d');
      const fl = Array.isArray(B.floor) ? B.floor : ['#C9C8CC', '#C2C1C6']; c.fillStyle = fl[0]; c.fillRect(0, 0, W, H); for (let y = 0; y < H; y += 40) for (let x = (y / 40 % 2) * 40; x < W; x += 80) { c.fillStyle = fl[1] || fl[0]; c.fillRect(x, y, 40, 40); }
      c.font = 'bold 13px sans-serif'; c.fillStyle = land !== 'scorehall' ? '#FFFFFF' : '#1A1A22';
      const cutOf = s => { const g = s.cv.getContext('2d'), w = s.cv.width, h = s.cv.height, e = [g.getImageData(0, 0, w, 1), g.getImageData(0, h - 1, w, 1), g.getImageData(0, 0, 1, h), g.getImageData(w - 1, 0, 1, h)]; let mx = 0; for (const d of e) for (let i = 3; i < d.data.length; i += 4) mx = Math.max(mx, d.data[i]); return mx; };
      let i = 0, cut = 0, n = 0; const ms = [];
      const put = (s, label) => { const x = 10 + cell * (i + 0.5), y = 30 + cell * 0.55; c.drawImage(s.cv, x - s.half, y - s.half); c.fillText(label, x - cell * 0.45, 20); i++; };
      window.__CHO_GL = 0; if (S) S.bio = land; DunArt.monCache.clear();
      for (const md of MODES2D[t]) put(DunArt.monSprite(t, rp, 0.5 / nf, col0, md, false), '2D ' + (md || 'idle'));
      if (gpu) { DunArt.monCache.clear(); window.__CHO_GL = 1; S.bio = land;
        for (const mq of modes) { const [m1, colq] = mq.split('@'), [md, fr] = m1.split(':'), col = colq || col0; for (const lf of faced && md !== 'die' ? [false, true] : [false]) { const tb = performance.now(), f = +fr || 0, ph = md === 'die' ? (f + 0.5) / 4 : (f + 0.5) / nf, s = DunArt.monSprite(t, rp, ph, col, lf ? md + '<' : md, false); ms.push(Math.round(performance.now() - tb)); n++; cut = Math.max(cut, cutOf(s)); put(s, (md || 'idle') + (fr ? ' f' + fr : '') + (colq ? ' ' + colq.slice(1, 4) : '') + (lf ? ' L' : '')); await new Promise(r => setTimeout(r, 0)); } } }
      return { url: cv.toDataURL('image/png'), land, n, ms, cutAlpha: cut, over: S ? S.stats.over[t] : null, baked: S ? S.stats.baked : 0 }; }, [t, RPX, MODES, MODES2D, info.gpu, LANDQ || LAND[t]]);
    fs.writeFileSync(path.join(OUT, `studio-${t}${LANDQ ? '-' + LANDQ : ''}${info.gpu ? '' : '-2d'}.png`), Buffer.from(r.url.split(',')[1], 'base64'));
    delete r.url; lg(t + ' ' + JSON.stringify(r));
  }
  if (info.gpu) lg('stats ' + JSON.stringify(await page.evaluate(() => { const s = window.CHO_BROOD.stats; return { models: s.models.map(m => m.name + ':' + m.tris + 't/' + m.meshMs + 'ms/' + m.passMs + 'ms'), baked: s.baked, over: s.over, mem: window.CHO_BROOD.mem() }; })));
  lg('errors ' + JSON.stringify(errors.slice(0, 6)));
  await browser.close();
})();
