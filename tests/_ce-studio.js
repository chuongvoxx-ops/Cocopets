// v481 CE: a studio sheet of the Sea of Fallen Colours' painted pictures (no stage needed): every prop in its land (each painted variant),
// the prism crystal whole / broken, the trials' pieces, the lands' textures (floor, bank, roof, cliff, bridge) and the far views' strips
// -> shots/v481-CE/studio-<what>.png.  env: HTML, WHAT (props | pieces | tex | sky | all), P (picture px per tile, 44)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 1400, height: 900 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') errors.push('console: ' + m.text().slice(0, 200)); });
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.COL_PROPS && window.COL_SKY && window.BELPROPS, null, { timeout: 600000 });
  const what = (process.env.WHAT || 'all').split(','), P = +(process.env.P || 44), fs = require('fs'), dir = path.resolve(__dirname, '..', 'shots', 'v481-CE'); fs.mkdirSync(dir, { recursive: true });
  for (const w of (what[0] === 'all' ? ['props', 'pieces', 'tex', 'sky'] : what)) {
    const t0 = Date.now();
    const info = await page.evaluate(([w, P]) => { const A = window.COL_PROPS, K = window.COL_SKY, cv = document.createElement('canvas'), c = cv.getContext('2d'); cv.id = 'ceStudio'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;background:#000'; const L3 = ['gry', 'ref', 'dep'], BG = { gry: '#C9C8CC', ref: '#E4F4F6', dep: '#2E2E58' }, out = { n: 0, ms: 0 };
      const t0 = performance.now(), lab = (s, x, y) => { c.fillStyle = '#FFF'; c.font = '12px sans-serif'; c.fillText(s, x, y); };
      if (w === 'props' || w === 'pieces') { const list = w === 'props' ? [['gry', ['bleachcoral', 'driftwood', 'greyrock', 'prismshard', 'greylighthouse']], ['ref', ['glasscoral', 'crystalarch', 'prismspire', 'lightkelp', 'glassurchin']], ['dep', ['huebloom', 'meteorshard', 'starcoral', 'voidpearl', 'huecolumn']]]
          : [['gry', ['prismcrystal', 'colfont', 'colpane', 'fstone', 'fshell', 'fpool', 'fglint']], ['ref', ['prismcrystal', 'collens', 'fslab', 'fbeads']], ['dep', ['prismcrystal', 'fchip']]];
        cv.width = 1400; cv.height = 1400; c.fillStyle = "#111"; c.fillRect(0, 0, cv.width, cv.height); let y = 10;
        for (const [L, kinds] of list) { let x = 10, rowH = 0; c.fillStyle = BG[L]; c.fillRect(0, y, cv.width, 290); for (const k of kinds) { const D = A.DEF[k]; for (let v = 0; v < (D.nv || 2); v++) { const s = A.sprite(k, v, P, L); out.n++; if (!s) { lab('X ' + k, x, y + 20); x += 60; continue; } const sc = 1; if (x + s.cv.width > cv.width - 10) { x = 10; y += rowH + 4; rowH = 0; } c.drawImage(s.cv, x, y + 4); lab(k + ' ' + v, x, y + s.cv.height + 4); x += s.cv.width + 6; rowH = Math.max(rowH, s.cv.height + 16); } } y += Math.max(rowH, 290) + 6; }
        out.used = y; }
      if (w === 'tex') { cv.width = 1400; cv.height = 900; c.fillStyle = '#111'; c.fillRect(0, 0, 1400, 900); let y = 6;
        for (const L of L3) { let x = 6; for (const n of ['floor', 'bank', 'roof', 'cliff', 'bridge', 'bunder']) { const t = A.tex(n + ':' + L, 40); out.n++; if (!t) { lab('X ' + n, x, y + 20); x += 60; continue; } const sc = n === 'floor' || n === 'roof' ? 0.75 : 0.75; c.drawImage(t.cv, x, y, t.cv.width * sc, t.cv.height * sc); lab(n + ':' + L, x, y + t.cv.height * sc + 12); x += t.cv.width * sc + 8; } y += 6 * 40 * 0.75 + 20; } }
      if (w === 'sky') { cv.width = 1400; cv.height = 900; let y = 0; for (const land of ['greyshore', 'prismreef', 'huedeep']) { const T = 28, V = { W: 1400, H: 300, T, sx: x => (x - 20) * T + 700, sy: yy => (yy - 0) * T + 150, t: 3, land, top: 7, bot: 12, k: 1 };
          c.save(); c.translate(0, y); c.beginPath(); c.rect(0, 0, 1400, 300); c.clip(); K.vista(c, V, {}); c.restore(); out.n++; y += 300; } }
      out.ms = Math.round(performance.now() - t0); document.body.appendChild(cv); return Object.assign(out, { w: cv.width, h: cv.height, stats: (({ painted, paintMs, tex, texMs }) => ({ painted, paintMs: Math.round(paintMs), tex, texMs: Math.round(texMs) }))(A.stats) }); }, [w, P]);
    await page.setViewportSize({ width: Math.max(400, info.w), height: Math.max(300, info.h) });
    await page.locator('#ceStudio').screenshot({ path: path.join(dir, `studio-${w}.png`) });
    await page.evaluate(() => { const e = document.getElementById('ceStudio'); if (e) e.remove(); });
    console.log(w, JSON.stringify(info), ((Date.now() - t0) / 1000).toFixed(1) + 's');
  }
  console.log('errors', JSON.stringify(errors.slice(0, 6)));
  await b.close();
})();
