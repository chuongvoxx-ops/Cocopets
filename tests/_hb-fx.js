// (v476 HB) each HB-FX kind (730..738, laid over: solid) and Rift 07's LE-FX 620..624 (added light) put on a pale regolith-grey canvas through FGFX: how much each changes the picture
// (0 = it draws nothing: the SwiftShader branch check) -> OUT (shots/v476-HB/studio-fx.png)   usage: HTML=... node tests/_hb-fx.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'), fs = require('fs');
(async () => {
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }); const p = await b.newPage({ viewport: { width: 800, height: 600 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.resolve(process.env.HTML)); await p.waitForFunction(() => window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX, null, { timeout: 90000 }); await p.waitForTimeout(1500);
  const r = await p.evaluate(async () => { const F = window.NIDHOGG_MOVES.FGFX; window.__NG_GL = 1; const ok = F.usable(); const N = 14, S = 180, cv = document.createElement('canvas'); cv.width = N * S; cv.height = S; const c = cv.getContext('2d'); c.fillStyle = '#A0A2AC'; c.fillRect(0, 0, N * S, S);
    const R = 80, X = i => i * S + S / 2, Y = S / 2;
    const L = [[730, (q, i) => q.quad(730, X(i), Y, R, 0, 0, R, '#E89A5A', 1, 0.6, 1.3, 4 + 1.57)], [731, (q, i) => q.quad(731, X(i), Y, R, 0, 0, R * 0.35, '#D9607E', 1, 0.7, 1.1, 3)], [732, (q, i) => q.quad(732, X(i) - R * 0.8, Y, R * 1.6, 0, 0, R * 1.6, '#2FB39A', 1, 0.6, 1.7, 0.5)],
      [733, (q, i) => q.quad(733, X(i) - R * 0.8, Y, R * 1.6, 0, 0, R * 1.6, '#2FB39A', 1, 0.9, 2.1, 0.5)], [734, (q, i) => q.quad(734, X(i), Y, R, 0, 0, R * 0.3, '#8C90A2', 1, 0.2, 1.4, 4)], [735, (q, i) => q.quad(735, X(i), Y, R, 0, 0, R, '#B9C6E0', 1, 0.7 + 10 * 8, 1.3, 1)],
      [736, (q, i) => q.quad(736, X(i), Y, R, 0, 0, R, '#8C90A2', 1, 0.9, 2.2, 0)], [737, (q, i) => q.quad(737, X(i), Y - R * 0.5, R, 0, 0, R, '#8E6CF0', 1, 1.5, 1.57 + 10 * 25, 0.03)], [738, (q, i) => q.quad(738, X(i), Y, R * 0.6, 0, 0, R, '#8E6CF0', 1, 1.6, 1.3, 2)],
      /* (v476 HB-fix) Rift 07's LE-FX kinds 620..624 (added light), its branches now separate ifs: each must draw */
      [620, (q, i) => q.quad(620, X(i), Y, R, 0, 0, R, '#FFE6A8', 1, 0.45, 1, 1)], [621, (q, i) => q.quad(621, X(i), Y, R, 0, 0, R * 0.6, '#7A6CF0', 1, 1.3, 1, 0.5)], [622, (q, i) => q.quad(622, X(i), Y, R * 0.4, 0, 0, R, '#FFB050', 1, 2.1, 1, 0)],
      [623, (q, i) => q.quad(623, X(i), Y, R, 0, 0, R * 0.3, '#FFE6A8', 1, 1.7, 1, 0)], [624, (q, i) => q.quad(624, X(i), Y, R * 0.6, 0, 0, R, '#FFF0C0', 1, 3.3, 0.6, 0)]];
    for (let k = 0; k < 3; k++) { const Q = F.begin(c, null); L.forEach(([kd, f], i) => f(Q, i)); F.flush(c); await new Promise(r => requestAnimationFrame(r)); }
    await new Promise(r => setTimeout(r, 50)); const d = c.getImageData(0, 0, N * S, S).data, out = {};
    L.forEach(([k], i) => { let s = 0; for (let y = 0; y < S; y++) for (let x = i * S; x < i * S + S; x++) { const j = (y * N * S + x) * 4; s += Math.abs(d[j] - 160) + Math.abs(d[j + 1] - 162) + Math.abs(d[j + 2] - 172); } out[k] = Math.round(s / 1000); });
    return { ok, out, url: cv.toDataURL() }; });
  const o = path.resolve(process.env.OUT || path.resolve(__dirname, '../shots/v476-HB/studio-fx.png')); fs.mkdirSync(path.dirname(o), { recursive: true }); fs.writeFileSync(o, Buffer.from(r.url.split(',')[1], 'base64'));
  console.log('usable', r.ok, JSON.stringify(r.out)); console.log('errors', JSON.stringify(errs.slice(0, 4))); await b.close(); })();
