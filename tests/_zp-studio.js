// v486 ZP (test only): the fifteen sculptures of CATH_SCULPT baked on the GPU outside the game, laid out on a studio sheet: per
// sculpture three idle frames, a hit flash, and its frame drawn on its dungeon's floor colour. Prints bake times and sizes.
//   HTML=<test build> OUT=<png> node tests/_zp-studio.js   (env LOWFX=1, STILL=1, P=<px a tile>)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const html = process.env.HTML, out = process.env.OUT || '/tmp/zp-studio.png', P = +process.env.P || 64;
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 2400, height: 1050 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') console.log('console:', m.text().slice(0, 300)); });
  await page.goto('file://' + path.resolve(html));
  await page.waitForFunction(() => window.__pp, null, { timeout: 120000 });
  const r = await page.evaluate(async ([P, lowFx, still]) => {
    window.__NG_GL = 1; if (!window.__pp.st) window.__pp.quickStart('Bot'); if (lowFx) window.__pp.st.lowFx = true; if (still) window.__CATH_STILL = 1;
    const S = window.CATH_SCULPT, res = { ok: S.glOK(), kinds: {} };
    const cols = { 1: '#EEE6E2', 2: '#0B0812', 3: '#1F242E' };
    const NC = Math.max(...[1, 2, 3].map(e => S.KIND_OF[e].length)), CW = 240 * NC, CH = 1050; const cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d'); c.fillStyle = '#2A2632'; c.fillRect(0, 0, CW, CH);
    const cw = CW / NC, chh = CH / 3;
    for (const [i, k] of S.KINDS.entries()) { const D = S.DEF[k], t0 = performance.now(); const K = S.plan(k, P, D.el); if (!K) { res.kinds[k] = 'noplan'; continue; }
      for (let f = 0; f < K.nf; f++) S.bakeFrame(k, f); const ms = performance.now() - t0;
      const col = S.KIND_OF[D.el].indexOf(k), row = D.el - 1, x0 = col * cw, y0 = row * chh; c.fillStyle = cols[D.el]; c.fillRect(x0 + 2, y0 + 2, cw - 4, chh - 4);
      const sc = Math.min(1, (chh - 30) / K.H, (cw / 2.2) / K.W); const pick = K.nf > 1 ? [0, Math.floor(K.nf / 3), Math.floor(2 * K.nf / 3)] : [0];
      pick.forEach((f, j) => { const im = K.cv[f]; if (!im) return; const w = K.W * sc * (j ? 0.55 : 1), h = K.H * sc * (j ? 0.55 : 1), bx = j ? x0 + cw * 0.62 + (j - 1) * cw * 0.2 : x0 + 8, by = j ? y0 + chh - h - 24 : y0 + chh - h - 18; c.drawImage(im, bx, by, w, h);
        if (j === 2) { c.save(); c.globalCompositeOperation = 'lighter'; c.globalAlpha = 0.5; c.drawImage(im, bx, by, w, h); c.restore(); } });
      c.fillStyle = D.el === 1 ? '#3A2030' : '#E8E0F0'; c.font = '700 13px sans-serif'; c.fillText(k + ' ' + K.W + 'x' + K.H, x0 + 6, y0 + 16);
      res.kinds[k] = { W: K.W, H: K.H, nf: K.nf, ms: Math.round(ms), ready: K.ready, failed: K.failed }; }
    document.body.appendChild(cv); cv.style.position = 'fixed'; cv.style.left = '0'; cv.style.top = '0'; cv.style.zIndex = 99999;
    res.mem = S.mem; res.stats = Object.assign({}, S.STATS); res.buffers = S.gpuBuffers(); return res; }, [P, !!process.env.LOWFX, !!process.env.STILL]);
  console.log(JSON.stringify(r, null, 1));
  await page.screenshot({ path: out });
  console.log('page errors:', JSON.stringify(errors.slice(0, 5))); await browser.close();
})();
