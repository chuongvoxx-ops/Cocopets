// (v561 WP) the in-battle look of the weapons at the game's scale: each family's first and last weapon drawn by WEAPON_GL.draw (the battle
// path) at headings round the clock, a pet-sized marker for scale. usage: HTML=test.html OUT=/abs/out.png [K=46] [IDS=BS02,CL10,...] node tests/_wp-poses.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const IDS = (process.env.IDS || 'BS02,BS10,CL01,CL09,DD03,DD10,SP02,SP10,SA04,SA10').split(','), K = +(process.env.K || 46);
  const page = await browser.newPage({ viewport: { width: 900, height: IDS.length * 110 + 20 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Weapon GL|shader/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const r = await page.evaluate(([IDS, K]) => {
    const G = self.WEAPON_GL, W = self.WEAPONS; if (!G.usable()) return 'no gl';
    const cv = document.createElement('canvas'); cv.width = 900; cv.height = IDS.length * 110 + 20; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', zIndex: 99999 }); document.body.appendChild(cv); const c = cv.getContext('2d');
    c.fillStyle = '#3A3348'; c.fillRect(0, 0, cv.width, cv.height); c.strokeStyle = 'rgba(255,255,255,.06)'; for (let x = 0; x < 900; x += K) for (let y = 0; y < cv.height; y += K) c.strokeRect(x, y, K, K);
    IDS.forEach((id, row) => { const d = W.BY_ID[id], F = W.FAM[d.f], len = 0.78 * F.len, y = 70 + row * 110;
      c.fillStyle = '#E8DCC0'; c.font = '12px sans-serif'; c.fillText(d.name, 6, y - 50);
      c.fillStyle = 'rgba(255,190,220,.5)'; c.beginPath(); c.ellipse(40, y - 20, 18, 22, 0, 0, 7); c.fill();
      [0, 0.8, 1.6, 2.4, 3.2, 4.0, 4.8, 5.6].forEach((yaw, i) => { const X = 120 + i * 98; G.draw(c, [{ def: d, X, Y: y, z: 0.45, yaw, pitch: d.f === 'sa' ? 0 : -0.15, roll: d.f === 'sa' ? 0 : 0.3, len, glow: i === 7 ? 1 : 0, open: i === 6 ? 1 : 0, k: K, t: 1.2 + i, sub: 0, petals: 0, pist: 0, stars: 2, bell: 0 }]); c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(X, y, 6, 2.5, 0, 0, 7); c.fill(); }); });
    return { stats: G.STATS };
  }, [IDS, K]);
  console.log(JSON.stringify(r)); if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
  console.log('errors', errors.length, errors.slice(0, 5)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
