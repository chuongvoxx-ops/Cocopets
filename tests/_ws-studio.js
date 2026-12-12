// (v496 WS) JORM_WATER close up, outside the fight: the real painter (FGFX) on a canvas of its own over a dark field, the water driven
// through its public API exactly as the ultimate drives it. Sheets: sizes (the sphere at r 0.6 / 1.4 / 2.4 / 3.4 tiles), stages (gather,
// form, compress, held), release (t after burst), drain. GPU path on SwiftShader; NOWEBGL=1 the 2D fallback.
// usage: HTML=x.html OUT=dir [NOWEBGL=1] [LOW=1] node tests/_ws-studio.js [sheet...]
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/home/claude/work/jorm/p2/ws', sheets = process.argv.slice(2).length ? process.argv.slice(2) : ['sizes', 'stages', 'release', 'drain'];
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: [...(process.env.NOWEBGL ? ['--disable-3d-apis', '--disable-webgl'] : []), '--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await browser.newPage({ viewport: { width: 1200, height: 900 }, deviceScaleFactor: 1 });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (m.type() === 'error' || /shader|GFX|WATER/i.test(m.text())) errors.push('console: ' + m.text().slice(0, 400)); });
  await page.addInitScript(() => { window.__NG_GL = 1; let sd = 777; Math.random = () => { sd = (sd * 16807) % 2147483647; return (sd - 1) / 2147483646; }; });
  await page.goto('file://' + path.resolve(process.env.HTML || 'test-ws.html')); await page.waitForFunction(() => window.__pp && window.JORM_WATER, null, { timeout: 120000 });
  const info = await page.evaluate(low => { const F = window.NIDHOGG_MOVES.FGFX; window.__LOW = !!low; return { usable: F.usable(), info: F.info(), wok: JORM_WATER.ok() }; }, !!process.env.LOW);
  console.log('painter', JSON.stringify(info));
  fs.mkdirSync(OUT, { recursive: true });
  // one panel: W x H canvas, world C at (0, 0), camera so C's floor point is at (W/2, H*0.78), tile px T; fn(W, t) drives the API before each step
  const shot = async (name, panels) => {
    const r = await page.evaluate(panels => {
      const W = window.JORM_WATER, cw = 400, ch = 450, cv = document.createElement('canvas'); cv.width = cw * panels.length; cv.height = ch; const c = cv.getContext('2d'); c.fillStyle = '#05060e'; c.fillRect(0, 0, cv.width, cv.height);
      const res = []; for (let i = 0; i < panels.length; i++) { const P = panels[i], T = P.T || 34;
        // a dark floor with a grid so the floor layers read
        c.save(); c.translate(i * cw, 0); c.beginPath(); c.rect(0, 0, cw, ch); c.clip(); const gr = c.createLinearGradient(0, 0, 0, ch); gr.addColorStop(0, '#0a1630'); gr.addColorStop(1, '#16243a'); c.fillStyle = gr; c.fillRect(0, 0, cw, ch);
        c.strokeStyle = 'rgba(120,150,190,0.12)'; for (let g = -12; g <= 12; g++) { c.beginPath(); c.moveTo(cw / 2 + g * T, ch * 0.4); c.lineTo(cw / 2 + g * T * 1.6, ch); c.stroke(); } for (let g = 0; g < 10; g++) { const y = ch * 0.4 + g * g * 5 + g * 10; c.beginPath(); c.moveTo(0, y); c.lineTo(cw, y); c.stroke(); }
        const ox = cw / 2, oy = ch * (P.oy || 0.8), sx = x => ox + x * T, sy = y => oy + y * T;
        W.begin(0, 0, { seed: P.seed || 11, dir: 1 }); const S0 = P.set0 || {}; W.set(Object.assign({ x: 0, y: 0, z: 4, r: 1.5, alpha: 1, form: 1, pressure: 0.4, turb: 0.4, ribbons: 6 }, S0));
        let t = 0; const dt = 1 / 30, steps = Math.round((P.t || 2) / dt); const tl = P.tl || [];
        for (let k = 0; k < steps; k++) { for (const e of tl) if (t + 1e-6 >= e[0] && !e.done) { e.done = true; if (e[1] === 'burst') W.burst(); else if (e[1] === 'set') W.set(e[2]); else if (e[1] === 'drain') W.drain(e[2]); }
          if (P.drainRate && t > P.drainAt) W.drain(Math.min(1, (t - P.drainAt) * P.drainRate)); W.step(dt); t += dt; }
        for (let f = 0; f < (P.feeds || 0); f++) W.feed(f, f % 2 ? cw * 0.85 : cw * 0.15, ch * (0.25 + 0.12 * (f >> 1)), 1);
        if (P.feeds) for (let k = 0; k < 15; k++) W.step(dt);
        W.view(sx, sy, T, !!P.low || !!window.__LOW); W.drawGround(c); W.drawBack(c); W.drawFront(c, null);
        c.restore(); c.fillStyle = '#9fb3d0'; c.font = '13px sans-serif'; c.fillText(P.label || '', i * cw + 8, 18); res.push({ label: P.label, q: W.STATS.quads, drops: W.live }); W.STATS.quads = 0; }
      W.end(); return { url: cv.toDataURL('image/png'), res }; }, panels);
    const f = `${OUT}/ws-${name}${process.env.NOWEBGL ? '-nowebgl' : ''}${process.env.LOW ? '-low' : ''}.png`; fs.writeFileSync(f, Buffer.from(r.url.split(',')[1], 'base64')); console.log('shot', f, JSON.stringify(r.res)); };
  const S = {
    sizes: [{ label: 'r 0.6', set0: { r: 0.6, z: 3 }, T: 40 }, { label: 'r 1.4', set0: { r: 1.4 }, T: 40 }, { label: 'r 2.4', set0: { r: 2.4, z: 5 }, T: 34, oy: 0.9 }, { label: 'r 3.4 (close)', set0: { r: 3.4, z: 5.5 }, T: 30, oy: 0.95 }],
    stages: [{ label: 'gather (stage 1)', set0: { r: 0.35, form: 0, pressure: 0.1, ribbons: 0, gather: 1, z: 4 }, t: 1.6, T: 22, oy: 0.62 },
      { label: 'form (stage 2)', set0: { r: 1.1, form: 0.35, pressure: 0.25, ribbons: 2.5, gather: 1 }, t: 2.5, T: 28, feeds: 4 },
      { label: 'compression (stage 3)', set0: { r: 2.0, form: 1, pressure: 0.65, turb: 0.6, ribbons: 6.5, z: 4.5 }, t: 2, T: 30 },
      { label: 'max pressure (stage 4)', set0: { r: 1.5, form: 1, pressure: 1, turb: 1, compress: 1, ribbons: 8, z: 4 }, t: 2, T: 34 }],
    release: [{ label: 'rupture +0.08 s', set0: { r: 1.4, pressure: 1, compress: 1, ribbons: 8, z: 4 }, t: 1.08, tl: [[1.0, 'burst']], T: 26, oy: 0.82 },
      { label: 'release +0.3 s', set0: { r: 1.4, pressure: 1, compress: 1, ribbons: 8, z: 4 }, t: 1.3, tl: [[1.0, 'burst']], T: 22, oy: 0.82 },
      { label: 'release +0.7 s', set0: { r: 1.4, pressure: 1, compress: 1, ribbons: 8, z: 4 }, t: 1.7, tl: [[1.0, 'burst']], T: 18, oy: 0.84 },
      { label: 'release +1.4 s', set0: { r: 1.4, pressure: 1, compress: 1, ribbons: 8, z: 4 }, t: 2.4, tl: [[1.0, 'burst']], T: 14, oy: 0.8 }],
    drain: [{ label: 'drain 0.1', set0: { r: 1.4, ribbons: 8 }, t: 3.0, tl: [[0.5, 'burst']], drainAt: 2.0, drainRate: 0.1, T: 16, oy: 0.7 },
      { label: 'drain 0.4', set0: { r: 1.4, ribbons: 8 }, t: 3.6, tl: [[0.5, 'burst']], drainAt: 2.0, drainRate: 0.25, T: 16, oy: 0.7 },
      { label: 'drain 0.7', set0: { r: 1.4, ribbons: 8 }, t: 4.2, tl: [[0.5, 'burst']], drainAt: 2.0, drainRate: 0.32, T: 16, oy: 0.7 },
      { label: 'drain 1.0', set0: { r: 1.4, ribbons: 8 }, t: 5.0, tl: [[0.5, 'burst']], drainAt: 2.0, drainRate: 0.34, T: 16, oy: 0.7 }],
  };
  for (const s of sheets) if (S[s]) await shot(s, S[s]);
  console.log('errors', JSON.stringify(errors.slice(0, 6))); await browser.close(); })();
