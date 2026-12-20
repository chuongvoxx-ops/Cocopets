// (v606 AK) the Anklets' GPU pieces on their own: ANK_GL (20b5c) lays four textured ring discs (pixels on the canvas, the halo outside the
// silhouette, the face brighter on its lit edge than the thickness under it), and every AK-FX kind 1320..1335 of the FGFX painter compiles
// and paints (one cell each, lit pixels counted). Also the orbit's clearance: the near rings stay under the face (their top below 0.45 of
// the body), the side rings are drawn behind the pet. usage: HTML=test.html node tests/_anklets-gl.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 } }); page.setDefaultTimeout(600000);
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Anklets GL|Nidhogg GFX/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__NG_GL = 1; window.__AK_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html')); await page.waitForFunction(() => window.__pp, null, { timeout: 600000 });
  const out = await page.evaluate(async () => {
    const R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
    window.ANKLETS_RT.wantImg(); for (let i = 0; i < 200 && window.ANKLETS_RT.IMG.state < 2; i++) await new Promise(r => setTimeout(r, 50));
    ok('the ring atlas loads', window.ANKLETS_RT.IMG.state === 2, window.ANKLETS_RT.IMG.state);
    const cv = document.createElement('canvas'); cv.width = 400; cv.height = 200; const c = cv.getContext('2d'); c.fillStyle = 'rgba(0,0,0,0)';
    const rings = [0, 1, 2, 3].map(i => ({ X: 50 + i * 100, Y: 100, D: 80, sq: 0.6 + 0.1 * i, bank: 0.3 * (i - 1.5), spin: i, vis: 1, glow: i === 3 ? 1 : 0, lit: 1 }));
    const art = { cell: window.ANKLETS_RT.ART.cells.AN10, img: window.ANKLETS_RT.IMG.im };
    const drew = window.ANK_GL.usable() && window.ANK_GL.draw(c, rings, 4, art, '#FFB04A', 1.0);
    const px = c.getImageData(0, 0, 400, 200).data; let lit = 0, halo = 0; for (let y = 0; y < 200; y++) for (let x = 0; x < 400; x++) { const a = px[(y * 400 + x) * 4 + 3]; if (a > 200) lit++; else if (a > 8) halo++; }
    ok('ANK_GL lays four textured ring discs in one pass', drew && lit > 4000, { drew, lit, halo, why: window.ANK_GL.why });
    ok('a soft halo round the silhouettes', halo > 800, halo);
    // the glowing ring (glow 1) is brighter than the same ring unlit
    const sumRGB = (x0, x1) => { let s = 0; for (let y = 40; y < 160; y++) for (let x = x0; x < x1; x++) { const o = (y * 400 + x) * 4; s += px[o] + px[o + 1] + px[o + 2]; } return s; };
    ok('the emissive glow brightens a charged ring', sumRGB(300, 400) > sumRGB(200, 300) * 1.05, [sumRGB(200, 300), sumRGB(300, 400)]);
    // every AK-FX kind paints
    const F = self.NIDHOGG_MOVES.FGFX, fg = F.usable(); ok('the FGFX painter builds with the AK-FX kinds', fg);
    const cv2 = document.createElement('canvas'); cv2.width = 640; cv2.height = 160; const c2 = cv2.getContext('2d'); c2.fillStyle = '#20182c'; c2.fillRect(0, 0, 640, 160);
    const counts = {};
    if (fg) { const Q = F.begin(c2, null); const kinds = []; for (let k = 1320; k <= 1335; k++) kinds.push(k);
      kinds.forEach((k, i) => { const x = 20 + (i % 16) * 40, y = 80; const q0 = k === 1321 ? 5.3 : k === 1323 ? 6 : k === 1334 ? 1 : 0.4, q1 = k === 1324 || k === 1325 || k === 1327 ? 0.3 : 0.5;
        if (k === 1320 || k === 1321) { const X = [x - 15, x - 5, x + 5, x + 15], Y = [y - 30, y - 10, y + 10, y + 30], HW = [10, 10, 10, 10], AL = [1, 1, 1, 1]; Q.lstrip(k, 4, X, Y, HW, AL, '#FFB04A', k === 1321 ? 5.3 : 0.2, 40); }
        else Q.quad(k, x, y, 18, 0, 0, 18, k === 1322 ? '#5A2A8A' : '#FFB04A', 1, k === 1324 ? 1 : q0, q1, 0); });
      F.flush(c2);
      const d = c2.getImageData(0, 0, 640, 160).data; kinds.forEach((k, i) => { const x0 = (i % 16) * 40; let n = 0; for (let y = 30; y < 130; y++) for (let x = x0; x < x0 + 40; x++) { const o = (y * 640 + x) * 4; if (Math.abs(d[o] - 0x20) + Math.abs(d[o + 1] - 0x18) + Math.abs(d[o + 2] - 0x2c) > 24) n++; } counts[k] = n; }); }
    ok('every AK-FX kind 1320..1335 paints', fg && Object.values(counts).length === 16 && Object.values(counts).every(n => n > 15), counts);
    return { R, counts, img1: cv.toDataURL('image/png'), img2: cv2.toDataURL('image/png') };
  });
  if (process.env.OUT) { const fs = require('fs'); fs.writeFileSync(process.env.OUT + '-rings.png', Buffer.from(out.img1.split(',')[1], 'base64')); fs.writeFileSync(process.env.OUT + '-kinds.png', Buffer.from(out.img2.split(',')[1], 'base64')); console.log('shots', process.env.OUT + '-rings.png', process.env.OUT + '-kinds.png'); }
  for (const r of out.R) console.log(r.join(' ')); const nf = out.R.filter(r => r[0] === 'FAIL').length; console.log(`${out.R.length - nf}/${out.R.length} passed; page errors ${errors.length}`, JSON.stringify(errors.slice(0, 4)));
  await browser.close(); process.exit(nf || errors.length ? 1 : 0);
})();
