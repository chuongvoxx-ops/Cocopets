// (v481 CM) Rift 10's brood's telegraphs side by side: for each land's floor (rows: the Grey Shore, the Prism Reefs, the Deep), each tell
// at its wind-up (60% of its time) as the engine's 2D draws it (20b drawZones' warn code, copied here) and as COL_BROOD paints it on the
// GPU (FGFX kinds 870..877, the same quads the layer lays: the same centre, radius, line, width, arc), plus their strikes, a paint stain,
// a greyling's drain and a charge's plume. The true area is outlined faintly in white on the GPU picture, to check the marks match it.
// usage: HTML=<build> node tests/_cm-tells.js [out shots/v481-CM/tells.png]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = path.resolve(__dirname, '..', process.argv[2] || 'shots/v481-CM/tells.png'); fs.mkdirSync(path.dirname(OUT), { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 800, height: 600 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message));
  await page.addInitScript(() => { window.__NG_GL = 1; window.__COL_GL = 1; });
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test-cm.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 900000 }); await page.waitForTimeout(300);
  const url = await page.evaluate(async () => {
    const P = window.__pp, { BIOMES } = P, CB = window.COL_BROOD, F = self.NIDHOGG_MOVES && NIDHOGG_MOVES.FGFX, T = 30, C = { HUE: ['#FF5C7A', '#FF9F43', '#FFE37A', '#5FE0A0', '#4FB8FF', '#B07CFF'], UNSEEN: '#E04CFF', UNSEEN2: '#4CFFD8', GLASS: '#C8EEF4', GREY_HI: '#E2E2EA' };   // (20zo's COL: not a page global)
    const hexA = (h, a) => { const s = h.replace('#', ''); return `rgba(${parseInt(s.slice(0, 2), 16)},${parseInt(s.slice(2, 4), 16)},${parseInt(s.slice(4, 6), 16)},${a})`; };
    // the engine's 2D warn (20b drawZones, as it is)
    const warn2D = (c, z, X, Y, u, t) => { const col = z.color || '#FF4D6D', pulse = 0.25 + 0.2 * Math.sin(t * 20); c.save(); c.globalAlpha = 0.4;
      if (z.shape === 'line') { c.translate(X, Y); c.rotate(z.a); c.fillStyle = hexA(col, 0.14 + u * 0.22); c.fillRect(0, -z.w * T / 2, z.len * T, z.w * T); c.strokeStyle = hexA(col, 0.6 + pulse); c.lineWidth = 2; c.setLineDash([8, 6]); c.strokeRect(0, -z.w * T / 2, z.len * T, z.w * T); c.setLineDash([]); c.fillStyle = hexA(col, 0.38); c.fillRect(0, -z.w * T / 2, z.len * T * u, z.w * T); }
      else if (z.shape === 'cone') { c.translate(X, Y); c.rotate(z.a); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, z.len * T, -z.spread, z.spread); c.closePath(); c.fillStyle = hexA(col, 0.15 + u * 0.28); c.fill(); c.strokeStyle = hexA(col, 0.75); c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, z.len * T * u, -z.spread, z.spread); c.closePath(); c.fillStyle = hexA(col, 0.25); c.fill(); }
      else { c.beginPath(); c.arc(X, Y, z.r * T, 0, 6.283); c.fillStyle = hexA(col, 0.12 + u * 0.18); c.fill(); c.strokeStyle = hexA(col, 0.6 + pulse); c.lineWidth = 2.5; c.stroke(); c.beginPath(); c.arc(X, Y, z.r * T * u, 0, 6.283); c.fillStyle = hexA(col, 0.28); c.fill(); }
      c.restore(); };
    const outline = (c, z, X, Y) => { c.save(); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = 1; c.setLineDash([3, 4]);
      if (z.shape === 'line') { c.translate(X, Y); c.rotate(z.a); c.strokeRect(0, -z.w * T / 2, z.len * T, z.w * T); } else if (z.shape === 'cone') { c.translate(X, Y); c.rotate(z.a); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, z.len * T, -z.spread, z.spread); c.closePath(); c.stroke(); } else { c.beginPath(); c.arc(X, Y, z.r * T, 0, 6.283); c.stroke(); } c.restore(); };
    const H = C.HUE, U = C.UNSEEN, U2 = C.UNSEEN2;
    // the tells: [label, maker, zone] (the zones as their AI makes them, 20zo)
    const TELLS = [['wisp splash', 'huewisp', { r: 1.4, color: H[1] }], ['ray beam', 'prismray', { shape: 'line', a: 0, len: 6, w: 0.7, color: '#FFFFFF' }], ['ray split', 'prismray', { shape: 'line', a: -0.7, len: 4, w: 0.6, color: H[4] }],
      ['lens beam caught', 'lensray', { shape: 'line', a: 0, len: 5, w: 0.7, color: '#FFFFFF' }], ['shardback charge', 'shardback', { shape: 'line', a: 0, len: 4.6, w: 1.2, color: C.GLASS }], ['wraith slash', 'chromawraith', { shape: 'cone', a: 0, len: 2.6, spread: 0.9, color: U }],
      ['Bleach drain', 'bleachpet', { r: 3.6, color: C.GREY_HI }], ['Bleach lunge', 'bleachpet', { shape: 'line', a: 0, len: 6, w: 1.8, color: C.GREY_HI }], ['Refract beam', 'refractpet', { shape: 'line', a: 0, len: 6, w: 1.0, color: H[2] }],
      ['Chroma blink', 'chromapet', { r: 2.4, color: U }], ['Chroma bloom', 'chromapet', { r: 1.3, color: U2 }]];
    const lands = ['greyshore', 'prismreef', 'huedeep'], cellW = 330, cellH = 230, W = cellW * (TELLS.length + 1), Hh = cellH * lands.length * 2 + 30;
    const cv = document.createElement('canvas'); cv.width = W; cv.height = Hh; const c = cv.getContext('2d'); c.fillStyle = '#111'; c.fillRect(0, 0, W, Hh);
    c.font = 'bold 15px sans-serif';
    const tellLookOf = (by, z) => { CB.bio = null; return null; };
    for (let li = 0; li < lands.length; li++) { const land = lands[li], B = BIOMES[land], fl = B.floor; CB.bio = land;
      for (let row = 0; row < 2; row++) { const y0 = 30 + (li * 2 + row) * cellH;
        c.fillStyle = fl[0]; c.fillRect(0, y0, W, cellH); for (let y = y0; y < y0 + cellH; y += 46) for (let x = ((y - y0) / 46 % 2) * 46; x < W; x += 92) { c.fillStyle = fl[1]; c.fillRect(x, y, 46, 46); }
        c.fillStyle = land === 'huedeep' ? '#FFF' : '#111'; c.fillText((row ? 'GPU ' : '2D ') + land, 8, y0 + 18);
        TELLS.forEach(([lab, by, z0], i) => { const z = Object.assign({ kind: 'warn', own: 'enemy' }, z0), x0 = cellW * (i + 1), X = x0 + (z.shape ? 30 : cellW / 2), Y = y0 + cellH / 2 + (z.shape === 'line' && z.a ? 60 : 8);
          c.save(); c.beginPath(); c.rect(x0, y0, cellW, cellH); c.clip();
          if (row === 0) warn2D(c, z, X, Y, 0.6, 0.3);
          c.restore(); if (row === 0) { c.fillStyle = land === 'huedeep' ? '#FFF' : '#111'; c.fillText(lab, x0 + 6, y0 + 18); } });
        if (row === 1 && F && F.usable()) { const Q = F.begin(c, null);
          TELLS.forEach(([lab, by, z0], i) => { const z = Object.assign({ kind: 'warn', own: 'enemy' }, z0), x0 = cellW * (i + 1), X = x0 + (z.shape ? 30 : cellW / 2), Y = y0 + cellH / 2 + (z.shape === 'line' && z.a ? 60 : 8), lk = CB.tellLook(by, z), sd = 7 + i;
            if (z.shape === 'line') { const dx = Math.cos(z.a), dy = Math.sin(z.a), L2 = z.len * T / 2, W2 = z.w * T * 0.62; Q.quad(871, X + dx * L2, Y + dy * L2, dx * L2, dy * L2, -dy * W2, dx * W2, lk.col, 1, 0.6, sd + 100 * lk.mode, z.len / z.w); }
            else if (z.shape === 'cone') { const R = z.len * T; Q.quad(872, X, Y, R, 0, 0, R, lk.col, 1, 0.6, sd, z.spread); }
            else { const R = z.r * T; Q.quad(870, X, Y, R, 0, 0, R, lk.col, 1, 0.6, sd, lk.mode); } });
          F.flush(c); TELLS.forEach(([lab, by, z0], i) => { const z = Object.assign({}, z0), x0 = cellW * (i + 1), X = x0 + (z.shape ? 30 : cellW / 2), Y = y0 + cellH / 2 + (z.shape === 'line' && z.a ? 60 : 8); outline(c, z, X, Y); }); }
      } }
    return cv.toDataURL('image/png'); });
  fs.writeFileSync(OUT, Buffer.from(url.split(',')[1], 'base64')); console.log(OUT, 'errors', JSON.stringify(errors.slice(0, 4)));
  await browser.close();
})();
