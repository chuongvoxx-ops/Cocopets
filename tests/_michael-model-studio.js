// (v612 MM) Michael studio: renders the GPU model alone (effects off unless asked) for the captures and polish passes.
// usage: HTML=<test.html or a mini page loading 20k5uz, 02f7, 02f9, 02fb> node tests/_michael-model-studio.js <outdir> <modes,comma> [W H]
//   modes: hero, views (front/side/3-4/rear at FORM), turn (the turnaround sheet: 4 views x forms 0/1/2), forms, head, serpent, wing, crown,
//   heart, gait (walk/trot/sprint strip), roar (roar strip), poses (contract poses), assemble, dissolve, compare (beside Jormungandr, same
//   scale and lighting), fight (fight size on a floor, beside Jormungandr), charge, frames:<name>:<n> (n PNG frames of an idle / run clip for a video)
//   env: FORM 0..2, BLOOM 0..1 (default 0: effects off), GLOW 0/1 (default 0)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.argv[2] || '/tmp/mm', MODES = (process.argv[3] || 'hero').split(','), W = +(process.argv[4] || 1500), H = +(process.argv[5] || 900);
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: { width: W, height: H } });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', m => { if (m.type() === 'error' || (m.type() === 'warning' && /Michael|Jorm/.test(m.text()))) errors.push('console: ' + m.text().slice(0, 1500)); });
  await page.goto('file://' + path.resolve(process.env.HTML || '/home/claude/work/michael-model/mini.html'));
  await page.waitForFunction(() => window.__pp || window.__mini, null, { timeout: 120000 });
  const ENV = { FORM: +(process.env.FORM || 0), BLOOM: +(process.env.BLOOM || 0), GLOW: process.env.GLOW === '1' };
  for (const MODE0 of MODES) {
    const [MODE, FNAME, FN] = MODE0.split(':');
    const nFrames = MODE === 'frames' ? +(FN || 60) : 1;
    for (let fi = 0; fi < nFrames; fi++) {
      const r = await page.evaluate(({ MODE, FNAME, fi, W, H, ENV }) => {
        window.__MI_GL = 1; window.__NG_GL = 1; window.__JM_GL = 1; window.__MI_GLHQ = 1; window.__JM_GLHQ = 1;
        const G = window.MICH_GL || (window.__pp && window.__pp.MICH_GL), J = window.JORM_GL; let cv = document.getElementById('mmcv');
        if (!cv) { cv = document.createElement('canvas'); cv.id = 'mmcv'; cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99999`; document.body.appendChild(cv); } cv.width = W; cv.height = H;
        const c = cv.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0);
        const bg = (a, b2, cc) => { const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, a); g.addColorStop(0.62, b2); g.addColorStop(1, cc); c.fillStyle = g; c.fillRect(0, 0, W, H); };
        bg('#1d1a15', '#0e0c0a', '#070605');
        const floor = () => { c.fillStyle = '#3f3b35'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? '#37332e' : '#47433c'; c.fillRect((i * 97) % W, (i * 53) % H, 64, 64); } };
        const t0 = performance.now(); G.ensure(false); G.ensure(true); const tb = performance.now() - t0; const res = [];
        const lab = (x, y, s, sz) => { c.fillStyle = '#F2E2B8'; c.font = '600 ' + (sz || 14) + 'px serif'; c.textAlign = 'center'; c.fillText(s, x, y); };
        const P = (o, f) => Object.assign(G.idle(f == null ? ENV.FORM : f, 1.3), o || {});
        const sim = (S, n, sz, step) => { const st = step || 1 / 60, t00 = S.t || 1; for (let i = 0; i < (n || 60); i++) { S.t = t00 + i * st; G.solve(0, 0, sz, S, { tile: sz / 2.6 }); } };
        const shadow = (x, y, w) => { const gr = c.createRadialGradient(x, y, 0, x, y, w); gr.addColorStop(0, 'rgba(0,0,0,0.6)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1, 0.28); c.translate(-x, -y); c.fillStyle = gr; c.beginPath(); c.arc(x, y, w, 0, 6.3); c.fill(); c.restore(); };
        const cells = []; const FNm = ['THE GOLDEN SOVEREIGN', 'THE LORD OF THUNDER (L4)', 'THE KING OF HEAVEN (L7)'];
        const VIEWS = [[1, 1, 'FRONT'], [1, 0, 'SIDE'], [1, 0.45, '3/4'], [-1, -1, 'REAR']];
        if (MODE === 'hero') cells.push({ x: W * 0.56, y: H * 0.9, size: H * 0.66, S: P({ yaw: 0.3 }), n: 'MICHAEL, THE CROWN OF HEAVEN · ' + FNm[ENV.FORM] });
        if (MODE === 'views') VIEWS.forEach(([f, y, n], i) => cells.push({ x: W * (0.15 + i * 0.24), y: H * 0.84, size: H * 0.27, S: P({ face: f, yaw: y }), n }));
        if (MODE === 'turn') [0, 1, 2].forEach(fm => VIEWS.forEach(([f, y, n], i) => cells.push({ x: W * (0.125 + i * 0.25) + (i === 1 ? W * 0.03 : 0), y: H * (0.3 + fm * 0.325), size: Math.min(H * 0.19, W * 0.115), S: P({ face: f, yaw: y }, fm), n: n + ' · FORM ' + fm, sz: 12 })));
        if (MODE === 'forms') [0, 1, 2].forEach((f, i) => cells.push({ x: W * (0.2 + i * 0.31), y: H * 0.9, size: Math.min(H * 0.44, W * 0.16), S: P({ yaw: 0.5 }, f), n: FNm[f] }));
        const focus = (nm, pz, o, n, i, nn, hide) => cells.push({ fx: W * ((i + 0.5) / nn), fy: H * 0.48, size: pz, S: P(o), n, focus: nm, clip: 1 / nn, hide });
        const HH = ['skull', 'jaw', 'chin', 'cheek', 'mb', 'mbs', 'nk', 'hseg', 'htip', 'thr', 'pc', 'pr'];
        if (MODE === 'head') { focus('head', 1500, { face: 1, yaw: 1.0, headAim: null }, 'HEAD, HORNS, MANE (3/4)', 0, 3); focus('head', 1500, { face: 1, yaw: 0.0, jaw: 0.0 }, 'HEAD (SIDE)', 1, 3); focus('head', 1500, { face: 1, yaw: 0.75, roar: 1, mane: 'roar', maneK: 1, horn: 0.8 }, 'ROAR: JAW IN STAGES, CHEEKS PART, MANE', 2, 3); }
        if (MODE === 'serpent') { focus('serpentHead', 2600, { face: 1, yaw: -0.4 }, 'THE SOVEREIGN SERPENT (IDLE)', 0, 3); focus('serpentHead', 2600, { face: 1, yaw: 0.3, serpentJaw: 1, serpentRise: 0.6 }, 'JAW OPEN, RISEN', 1, 3); focus('tailMid', 1700, { face: 1, yaw: 0.2 }, 'THE TAIL: VERTEBRAE, SCALES, CONDUITS', 2, 3); }
        if (MODE === 'wing') { focus('wing0L', 2300, { face: 1, yaw: 0.15, turbine: 1 }, 'SOVEREIGN WING ROOT: TURBINE, CRYSTAL CORE (MANE HIDDEN)', 0, 2, ['mb', 'mbs']); focus('wing1L', 1300, { face: 1, yaw: 0.2, wings: [1, 1, 1, 1], turbine: 0.6 }, 'EIGHT WINGS SPREAD: SOVEREIGN, DOMINION, JUDGMENT, SERAPHIC', 1, 2); }
        if (MODE === 'crown') { focus('crown', 2600, { face: 1, yaw: 0.5, crownNodes: 3 }, 'THE CROWN OF LEO (3 NODES LIT)', 0, 3); focus('crown', 1900, { face: 1, yaw: 0.5, crownNodes: 6, crownExpand: 1 }, 'EXPANDED, 6 NODES', 1, 3); focus('crown', 1600, { face: 1, yaw: 0.5, crownNodes: 6, crownSplit: 1, crownLift: 0.5 }, 'SPLIT: THE STORM MECHANISM', 2, 3); }
        if (MODE === 'heart') { focus('heart', 3000, { face: 1, yaw: 0.75, heart: 0.5 }, 'THE THUNDER HEART (HEAD AND MANE HIDDEN)', 0, 3, HH); focus('heart', 3000, { face: 1, yaw: 0.75, heart: 1, charge: 0.6 }, 'ACTIVE, CHARGED', 1, 3, HH); focus('heart', 2600, { face: 1, yaw: 0.75, heart: 1, heartOpen: 1 }, 'OPEN (ULTIMATE)', 2, 3, HH); }
        if (MODE === 'gait') [['WALK', 1.0, 1], ['TROT', 2.4, 2], ['SPRINT', 4.6, 3]].forEach(([n, sp, g], i) => [0.0, 0.25, 0.5, 0.75].forEach((ph, j) => cells.push({ x: W * (0.16 + j * 0.235), y: H * (0.3 + i * 0.325), size: H * 0.17, S: P({ speed: sp, gait: g, yaw: 0.0, wings: [0.5, 0.3, 0.2, 0.5] }), n: n + ' ' + (ph * 100) + '%', gaitPh: ph, sz: 11 })));
        if (MODE === 'roar') [0, 0.25, 0.5, 0.75, 1].forEach((v, i) => cells.push({ x: W * (0.12 + i * 0.195), y: H * 0.86, size: Math.min(H * 0.36, W * 0.1), S: P({ yaw: 0.6, roar: v, jaw: v, mane: 'roar', maneK: v, horn: v, wings: [0.8 + 0.2 * v, 0.6 + 0.4 * v, 0.5 + 0.4 * v, 0.7 + 0.3 * v], serpentRise: v, serpentJaw: v, crownExpand: v * 0.5, paw: { plant: v, slashL: 0, slashR: 0 } }), n: 'ROAR ' + v }));
        if (MODE === 'poses') { const L = [['IDLE', {}], ['SLASH L', { paw: { slashL: 0.55, slashR: 0, plant: 0 }, lean: 0.3, charge: 0.4 }], ['ROAR', { roar: 1, mane: 'roar', maneK: 1, horn: 1, paw: { plant: 1 } }], ['CHARGE (HORNS)', { crouch: 0.5, mane: 'charge', maneK: 1, wings: [0.1, 0.1, 0.1, 0.1], wingSweep: -1, horn: 1, charge: 0.8, lean: 0.4 }], ['DEFEND', { mane: 'defend', maneK: 1, crouch: 0.3 }],
          ['LEAP', { z: 1.2, vz: 3, wings: [1, 1, 1, 1], wingBeat: 1 }], ['LANDING', { land: 1, crouch: 0.2 }], ['ULT: CROWN, HEART OPEN', { mane: 'crown', maneK: 1, hornUnfold: 1, heartOpen: 1, heart: 1, crownLift: 1, crownExpand: 1, crownSplit: 0.6, crownNodes: 6, wings: [1, 1, 1, 1], serpentRise: 1, serpentJaw: 1, charge: 1 }], ['SERPENT STRIKE', { serpentAim: { x: 160, y: 10 }, serpentStrike: 1, serpentJaw: 1 }], ['COIL + HORN UNFOLD', { serpentCoil: 1, hornUnfold: 1, horn: 1 }]];
          L.forEach(([n, o], i) => cells.push({ x: W * (0.1 + (i % 5) * 0.2), y: i < 5 ? H * 0.46 : H * 0.94, size: W * 0.1, S: P(Object.assign({ yaw: 0.45 }, o)), n })); }
        if (MODE === 'assemble') [0.05, 0.15, 0.28, 0.4, 0.52, 0.64, 0.76, 0.9, 1].forEach((v, i) => cells.push({ x: W * (0.08 + (i % 5) * 0.21), y: i < 5 ? H * 0.46 : H * 0.94, size: W * 0.1, S: P({ yaw: 0.45, assemble: v }), n: 'ASSEMBLE ' + v, nosim: true }));
        if (MODE === 'dissolve') [0, 0.2, 0.4, 0.6, 0.8, 0.95].forEach((v, i) => cells.push({ x: W * (0.1 + (i % 3) * 0.33), y: i < 3 ? H * 0.46 : H * 0.94, size: W * 0.12, S: P({ yaw: 0.45, dissolve: v }), n: 'DISSOLVE ' + v, nosim: true }));
        if (MODE === 'charge') [0, 0.5, 1].forEach((v, i) => cells.push({ x: W * (0.19 + i * 0.31), y: H * 0.86, size: H * 0.42, S: P({ yaw: 0.5, charge: v, horn: v, heart: 0.4 + 0.6 * v }), n: 'CHARGE ' + v }));
        if (MODE === 'compare' || MODE === 'fight') {
          if (MODE === 'fight') floor();
          const sz = MODE === 'fight' ? 146 : H * 0.42, tile = MODE === 'fight' ? 56 : sz / 2.6, y0 = MODE === 'fight' ? H * 0.62 : H * 0.86, jf = (window.JORM_MOVES && window.JORM_MOVES.BIG) || 1;
          const SJ = J.idle(7, 1.3), SM = P({ yaw: 0.5 }, 2); for (let i = 0; i < 60; i++) { SJ.t = SM.t = 1 + i / 60; J.solve(0, 0, sz, SJ, { tile }); G.solve(0, 0, sz, SM, { tile }); }
          const xs = MODE === 'fight' ? [W * 0.3, W * 0.7] : [W * 0.28, W * 0.72];
          const tJ = performance.now(); const oj = J.draw(c, xs[0], y0, sz * jf, SJ, { tile, lod: MODE === 'fight', full: MODE !== 'fight', bloom: 0 }); const dJ = performance.now() - tJ, sJ = Object.assign({}, J.STATS);
          const tM = performance.now(); const om = G.draw(c, xs[1], y0, sz, SM, { tile, lod: MODE === 'fight', full: MODE !== 'fight', bloom: 0, glow: MODE === 'fight', shadow: MODE === 'fight' }) && G.out(SM); const dM = performance.now() - tM, sM = Object.assign({}, G.STATS);
          lab(xs[0], y0 + 34, 'JORMUNGANDR L7 · ' + sJ.tris + ' tris · ' + sJ.calls + ' calls'); lab(xs[1], y0 + 34, 'MICHAEL L7 · ' + sM.tris + ' tris · ' + sM.calls + ' calls');
          res.push({ jorm: { ok: !!oj, ms: Math.round(dJ), tris: sJ.tris, calls: sJ.calls, W: sJ.W, H: sJ.H }, mich: { ok: !!om, ms: Math.round(dM), tris: sM.tris, calls: sM.calls, W: sM.W, H: sM.H, pose: sM.msPose } }); }
        if (MODE === 'frames') { const run = FNAME === 'run', S = window.__clipS || (window.__clipS = P({ yaw: run ? 0.15 : 0.5, speed: run ? 4.4 : 0, gait: run ? 3 : 0 })); if (fi === 0) { S.t = 1; delete S._mi; }
          if (run) floor(); S.t = 1 + fi / 30; const sz = H * (run ? 0.42 : 0.6), x = run ? W * 0.55 : W * 0.55, y = H * (run ? 0.8 : 0.88);
          const o = G.draw(c, x, y, sz, S, { tile: sz / 2.6, full: true, bloom: 0, glow: false, shadow: run }); res.push({ ok: !!o }); if (fi === 0 && false) lab(x, y, ''); }
        if (MODE === 'spectral') { const L = []; for (let i = 0; i < 8; i++) { const S8 = P({ yaw: 0.2 + 0.1 * (i % 3), speed: 4, gait: 3, roar: i % 2 ? 0.6 : 0, mane: 'run' }, 2); S8.t = 1 + i * 0.13; for (let f = 0; f < 40; f++) { S8.t += 1 / 60; G.solve(0, 0, 170, S8, { tile: 65, spec: true }); } L.push({ X: W * (0.1 + (i % 4) * 0.25), Y: H * (i < 4 ? 0.42 : 0.88), size: 190, S: S8 }); }
          const t1 = performance.now(); const ok = G.drawSpectrals(c, L); res.push({ n: '8 SPECTRAL BEASTS, ONE PASS', ok, ms: Math.round(performance.now() - t1), tris: G.STATS.tris, calls: G.STATS.calls, items: G.STATS.items }); lab(W / 2, H - 20, 'THE HOST OF THUNDER: 8 SPECTRAL CELESTIAL LIONS IN ONE PASS · ' + G.STATS.tris + ' tris · ' + G.STATS.calls + ' calls'); }
        for (const C of cells) {
          let x = C.x, y = C.y; const S1 = C.S;
          if (C.gaitPh != null) { sim(S1, 120, C.size); const tile = C.size / 2.6; const ph0 = S1._mi.ph; let i = 0; while (S1._mi.ph < ph0 + C.gaitPh + 1 && i++ < 2000) { S1.t += 1 / 120; G.solve(0, 0, C.size, S1, { tile }); } }
          else if (!C.nosim) sim(S1, 60, C.size);
          if (C.focus) { const a = G.anchor(C.focus, C.size, S1, {}); x = C.fx - a.x; y = C.fy - a.y; c.save(); c.beginPath(); c.rect(C.fx - W * C.clip / 2, 0, W * C.clip, H); c.clip(); }
          else shadow(x, y, C.size * 0.55);
          const t1 = performance.now(); const o = G.draw(c, x, y, C.size, S1, { tile: C.size / 2.6, full: true, bloom: ENV.BLOOM, glow: ENV.GLOW, shadow: false, hide: C.hide });
          if (C.focus) c.restore();
          res.push({ n: C.n, ok: !!o, ms: Math.round(performance.now() - t1), tris: G.STATS.tris, calls: G.STATS.calls, items: G.STATS.items });
          lab(C.focus ? C.fx : x, C.focus ? H - 26 : y + 22, C.n, C.sz);
        }
        return { tb: Math.round(tb), nt: G.nt, ntL: G.ntL, res: MODE === 'frames' ? res.length : res };
      }, { MODE, FNAME, fi, W, H, ENV });
      const file = MODE === 'frames' ? path.join(OUT, FNAME + '-' + String(fi).padStart(4, '0') + '.png') : path.join(OUT, 'mm-' + MODE + (ENV.FORM ? '-f' + ENV.FORM : '') + '.png');
      await page.screenshot({ path: file });
      if (MODE !== 'frames' || fi === 0) console.log(MODE, JSON.stringify(r).slice(0, 1500));
    }
  }
  console.log('errors', JSON.stringify(errors.filter(e => !/GPU stall|Performance/.test(e)).slice(0, 6)));
  await browser.close();
})();
