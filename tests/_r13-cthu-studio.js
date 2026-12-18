// (R13 CT) Cthulhu's model alone (R13_CTHU_GL): every form and pose (and Excalibur's states) on a plain arena, at phone size, into PNGs.
// HTML=/tmp/cthugl.html OUT=/tmp/cthu node tests/_r13-cthu-studio.js [forms] [poses] [us]
//   forms: e.g. 1,2,3 (default all); poses: comma list (default all); us: comma list of P.u (default 0.35,0.66)
//   SHEET=1 also writes one contact sheet a form (needs python3 + PIL): OUT/sheet-f1.png ...
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path'), cp = require('child_process');
(async () => {
  const OUT = process.env.OUT || '/tmp/cthu'; fs.mkdirSync(OUT, { recursive: true });
  const FORMS = (process.argv[2] || '1,2,3').split(',').map(Number), ALL = ['idle', 'claw', 'tentacles', 'tide', 'call', 'cross', 'mosaic', 'doom', 'stagger', 'transform', 'false', 'endtime', 'die', 'sword'];
  const POSES = process.argv[3] ? process.argv[3].split(',') : ALL, US = (process.argv[4] || '0.35,0.66').split(',').map(Number);
  const DPR = +(process.env.DPR || 2);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } }); const errors = []; page.on('pageerror', e => errors.push(e.message)); page.on('console', m => { if (/Cthulhu|GLM|shader/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 800)); });
  await page.addInitScript(() => { window.__CTHU_GL = 1; window.__CTHU_GLHQ = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_CTHU_GL, null, { timeout: 240000 });
  const shots = [];
  const frame = async (name, spec) => {
    const r = await page.evaluate(([S, DPR]) => {
      const W = 390, H = 844, cv = document.createElement('canvas'); cv.width = W * DPR; cv.height = H * DPR; const c = cv.getContext('2d'); c.setTransform(DPR, 0, 0, DPR, 0, 0);
      // a plain arena: a storm sky, the sea, the stone platform (r tiles about (0, 0)), a ring of gold lines
      const A = { cx: 0, cy: 0, r: S.r || 12 }, T = S.T, camX = S.camX || 0, camY = S.camY || 0, sx = x => W / 2 + (x - camX) * T, sy = y => H * (S.hy || 0.55) + (y - camY) * T;
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0B1620'); g.addColorStop(0.5, '#123A40'); g.addColorStop(1, '#0A2A30'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      c.fillStyle = '#1C2628'; c.beginPath(); c.arc(sx(0), sy(0), A.r * T, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(232,190,90,.55)'; c.lineWidth = 1.5;
      for (const k of [0.35, 0.62, 0.9]) { c.beginPath(); c.arc(sx(0), sy(0), A.r * T * k, 0, Math.PI * 2); c.stroke(); }
      c.strokeStyle = 'rgba(0,0,0,.25)'; for (let i = -30; i <= 30; i++) { c.beginPath(); c.moveTo(sx(i), sy(-30)); c.lineTo(sx(i), sy(30)); c.stroke(); }
      // the pet (white) and a warning ring, to check they stay visible
      if (S.pet) { c.strokeStyle = 'rgba(255,80,80,.9)'; c.lineWidth = 3; c.beginPath(); c.arc(sx(S.pet[0]), sy(S.pet[1]), T * 1.6, 0, Math.PI * 2); c.stroke(); c.fillStyle = '#FFFFFF'; c.beginPath(); c.arc(sx(S.pet[0]), sy(S.pet[1]) - T * 0.4, T * 0.45, 0, Math.PI * 2); c.fill(); }
      const V = { X: null, sx, sy, T }, G = window.R13_CTHU_GL;
      const t0 = performance.now(); let ok = false, err = null;
      try { if (S.P) { ok = G.draw(c, V, Object.assign({ arena: A }, S.P)); if (!ok && S.fb !== false) G.draw2D(c, V, Object.assign({ arena: A }, S.P)); }
        if (S.sword) ok = G.drawSword(c, V, S.sword) || ok; } catch (e) { err = String(e && e.stack || e); }
      const ms = performance.now() - t0; c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#FFF'; c.font = (14 * DPR) + 'px sans-serif'; c.fillText(S.label || '', 8 * DPR, 20 * DPR);
      return { ok, ms: Math.round(ms), err, png: cv.toDataURL('image/png'), info: G.info() }; }, [spec, DPR]);
    const f = `${OUT}/${name}.png`; fs.writeFileSync(f, Buffer.from(r.png.split(',')[1], 'base64')); shots.push(f);
    console.log(name, r.ok, r.ms + 'ms', r.err || '', JSON.stringify({ box: r.info.box, items: r.info.items, tris: r.info.tris, meshMs: r.info.meshMs }));
  };
  // the cameras: forms 1 and 2 about the boss (his ground point low in the screen); form 3 the whole arena
  // (placed as the fight places him: his ground point north of the platform's rim, y = cy - r - [1.2, 2.6, 3.8][form - 1], r = 12.3)
  const CAM = { 1: { T: 24, camY: -11, hy: 0.6, r: 12.3, bossY: -13.5 }, 2: { T: 13, camY: -10, hy: 0.6, r: 12.3, bossY: -14.9 }, 3: { T: 10, camY: -6, hy: 0.6, r: 12.3, bossY: -16.1 } };
  for (const form of FORMS) { const C = CAM[form];
    for (const pose of POSES) { if (form < 3 && pose === 'endtime') continue;
      const us = pose === 'idle' ? [0] : US;
      for (const u of us) { const P = { x: 0, y: C.bossY || 0, form, pose, t: 3.3 + u * 2, u, aim: Math.PI / 2, glow: 0.6, hp: form === 1 ? 0.9 : form === 2 ? 0.4 : 0.1, hit: 0 };
        await frame(`f${form}-${pose}-${String(u).replace('.', '')}`, { P, T: C.T, camY: C.camY, hy: C.hy, r: C.r, pet: [1.5, (C.bossY || 0) + 9], label: `form ${form}  ${pose}  u ${u}` }); } } }
  // form 3 framed whole (the arena and all of him), and the dormant picture before the fight (his fingers on the rim, uncurling)
  if (FORMS.indexOf(3) >= 0) await frame('f3-overview', { P: { x: 0, y: -16.1, form: 3, pose: 'idle', t: 2, u: 0, aim: Math.PI / 2, glow: 0.6, hp: 0.1 }, T: 7, camY: -9, hy: 0.62, r: 12.3, pet: [1.5, 4], label: 'form 3 whole' });
  if (FORMS.indexOf(1) >= 0) for (const d of [1, 0.4]) await frame(`f1-dormant-${String(d).replace('.', '')}`, { P: { x: 0, y: -13.5, form: 1, pose: 'idle', t: 2, u: 1 - d, aim: Math.PI / 2, glow: 0.3, hp: 1, dormant: d }, T: 24, camY: -11, hy: 0.6, r: 12.3, label: `form 1 dormant ${d}` });
  // Excalibur's states (at the pet's size: T 40), and the clash with the dark sword
  if (!process.env.NOSWORD) { for (const [st, u] of [['stuck', 0.2], ['stuck', 1], ['drawn', 0.38], ['drawn', 0.9], ['clash', 0.5], ['slash', 0.35]]) await frame(`x-${st}-${String(u).replace('.', '')}`, { sword: { x: 0, y: 0, state: st, u, t: 2 }, T: 44, hy: 0.6, r: 6, label: `Excalibur ${st} u ${u}` });
    await frame('x-clash-both', { P: { x: 0, y: -6, form: 2, pose: 'sword', u: 0.85, t: 5, aim: Math.PI / 2, glow: 1, hp: 0.3, swordAt: { x: 0.4, y: 4 } }, sword: { x: 0.4, y: 4, state: 'clash', u: 0.5, t: 2 }, T: 13, camY: -2, hy: 0.6, r: 14, label: 'the clash' }); }
  // the 2D fallback
  await page.evaluate(() => { window.__CTHU_GL = 0; });
  if (!process.env.NO2D) for (const form of FORMS) { const C = CAM[form]; await frame(`f${form}-2d`, { P: { x: 0, y: C.bossY || 0, form, pose: 'idle', t: 2, u: 0, aim: Math.PI / 2 }, T: C.T, camY: C.camY, hy: C.hy, r: C.r, pet: [1.5, (C.bossY || 0) + 9], label: `form ${form} 2D` }); }
  console.log('errors', errors.length, errors.slice(0, 8)); await b.close();
  if (process.env.SHEET) { const py = `
import sys, glob, os
from PIL import Image
out = sys.argv[1]
groups = {}
for f in sorted(glob.glob(os.path.join(out, '*.png'))):
    n = os.path.basename(f)
    if n.startswith('sheet'): continue
    groups.setdefault(n.split('-')[0], []).append(f)
for k, fs in groups.items():
    ims = [Image.open(f).convert('RGB') for f in fs]; w, h = 390, 844; cols = min(6, len(ims)); rows = (len(ims) + cols - 1) // cols
    S = Image.new('RGB', (cols * w, rows * h), (0, 0, 0))
    for i, im in enumerate(ims): S.paste(im.resize((w, h)), ((i % cols) * w, (i // cols) * h))
    S.save(os.path.join(out, 'sheet-' + k + '.png')); print('sheet', k, len(ims))
`; fs.writeFileSync(path.join(OUT, '_sheet.py'), py); console.log(cp.execFileSync('python3', [path.join(OUT, '_sheet.py'), OUT]).toString()); }
})();
