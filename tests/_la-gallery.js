// (v554 LA) a gallery of Leviathan's GPU ice pictures (LEVI_ICE over the FGFX painter), on a dark and a pale floor: a visual check.
// usage: HTML=test.html OUT=/abs/out.png [T=1.3] node tests/_la-gallery.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/GFX|shader|ERROR|Levi/i.test(m.text())) errors.push(m.text().slice(0, 500)); });
  await page.addInitScript(() => { window.__NG_GL = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const r = await page.evaluate(T => {
    const F = self.NIDHOGG_MOVES.FGFX, I = self.LEVI_ICE; if (!F.usable()) return 'no fgfx';
    const cv = document.createElement('canvas'); cv.width = 1200; cv.height = 900; Object.assign(cv.style, { position: 'fixed', left: '0', top: '0', zIndex: 99999 }); document.body.appendChild(cv); const c = cv.getContext('2d');
    // two floors: a dark dungeon slate (top) and pale snow (bottom)
    for (let half = 0; half < 2; half++) { const y0 = half * 450; c.fillStyle = half ? '#D9E4EE' : '#2A2238'; c.fillRect(0, y0, 1200, 450); c.globalAlpha = 0.25; c.strokeStyle = half ? '#B9C6D6' : '#3B3150'; for (let x = 0; x < 1200; x += 48) for (let y = y0; y < y0 + 450; y += 48) c.strokeRect(x, y, 48, 48); c.globalAlpha = 1; }
    const t0 = performance.now();
    for (let half = 0; half < 2; half++) { const oy = half * 450, Q = F.begin(c, null);
      // row 1: frost growing (0.3, 0.7, 1), mist, vortex, ring (lament), ring (shock)
      I.frost(Q, 90, oy + 110, 80, 0.35, 1, 3.1, 0.5); I.frost(Q, 260, oy + 110, 80, 0.75, 1, 5.7, 0.5); I.frost(Q, 440, oy + 110, 90, 1, 1, 7.3, 0.6);
      I.mist(Q, 600, oy + 90, 60, 0.9, 2.2, 1); I.vortex(Q, 760, oy + 110, 90, 1, 1.4, 3.3, 1); I.ring(Q, 960, oy + 110, 100, 0.8, 1, 2.2, 0, 1); I.ring(Q, 1120, oy + 110, 70, 0.7, 1, 1.1, 1, 1);
      // row 2: crystals: spires (rising, grown, cracking, shattering), a cluster; shards
      const sp = (x, y, H, o) => I.spire(Q, x, y, H, o, 1);
      sp(60, oy + 330, 120, { seed: 11, rr: 0.16, sink: 0.6, glow: 0.5 }); sp(140, oy + 330, 140, { seed: 23, rr: 0.15, glow: 0.5, band: 0.5 }); sp(220, oy + 330, 130, { seed: 37, rr: 0.17, glow: 0.4, crack: 0.8 }); sp(300, oy + 330, 130, { seed: 41, rr: 0.17, glow: 0.4, crack: 1.5 });
      I.shade(Q, 450, oy + 340, 70, 1); [[-40, 0, 90, 0.3, 0.4], [30, -6, 120, -0.25, 1.3], [0, 8, 150, 0.05, 2.5], [-15, 14, 80, 0.5, 4.1], [45, 12, 70, -0.5, 5.5]].forEach(([dx, dy, h, l, az], j) => sp(450 + dx, oy + 340 + dy, h, { seed: 50 + j * 7, rr: 0.14, lean: Math.abs(l), az: l > 0 ? 0 : Math.PI, glow: 0.5 }));
      for (let j = 0; j < 6; j++) I.shard(Q, 560 + j * 26, oy + 280 + (j % 2) * 30, 30 + j * 3, 70 + j, j * 0.9, j * 1.3 + T, 0.5, 1);
      // breath, charge, column, tele
      I.breath(Q, 760, oy + 260, 1020, oy + 330, 26, 1, 5.3, 1, 1); I.charge(Q, 1110, oy + 250, 50, 0.8, 1, 2); I.column(Q, 1150, oy + 440, 30, 160, 1, 1, 3); I.tele(Q, 860, oy + 400, 80, 0.6, 1, 1.7, 6);
      F.flush(c);
      // row 3: the dome (formed, forming), veil, particles
      const Q2 = F.begin(c, null); I.dome(Q2, 1020, oy + 420, 110, 1, 3.3, half ? 1 : 0.6, 0); I.veil(Q2, 330, oy + 420, 160, 40, 1, 2.2, 0.35, 1);
      for (let j = 0; j < 12; j++) { const md = j % 4; Q2.quad(md === 3 ? 1186 : 1187, 560 + j * 22, oy + 420, 8, 0, 0, 8, '#FFFFFF', 1, md === 3 ? 0 : md, j, 0); }
      F.flush(c); }
    return { ms: performance.now() - t0, info: F.info(), stats: F.stats };
  }, +(process.env.T || 1.3));
  console.log(JSON.stringify(r)); if (process.env.OUT) await page.screenshot({ path: process.env.OUT });
  console.log('errors', errors.length, errors.slice(0, 5)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
