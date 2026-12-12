// (v495 JM) Jormungandr studio: renders the GPU model alone (forms, views, close-ups, poses, strips) on a deep-sea backdrop.
// usage: HTML=<test html or the mini page> node tests/_jm-studio.js [out.png] [modes,comma] [dpr]
//   modes: one, hero, forms, views, poses, head, wing, reactor (closed / open / risen), enter, dissolve, spectral, parts, nogl (the 2D
//   model; full build only), compare (beside Gabriel / Raziel at the same scale; full build only), low. env: KT (form 1..3), FX=0 (no
//   glow lights), HIDE (parts), W, H, BLOOM (0..1)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const OUT0 = process.argv[2] || '/home/claude/work/jorm/jm/studio.png', MODES = process.argv[3] || 'one', DPR = +(process.argv[4] || 1);
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog', '--allow-file-access-from-files'] });
  const W = +(process.env.W || 1500), H = +(process.env.H || 900);
  const page = await browser.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: DPR });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1])); page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') errors.push('console: ' + m.text().slice(0, 1500)); });
  await page.addInitScript(([kt, hide, fx, hq, blm]) => { window.__KT = kt; window.__HIDE = hide ? hide.split(',') : null; window.__FX = fx; if (hq === '1') window.__JM_GLHQ = 1; window.__BLOOM = blm; }, [process.env.KT || '1', process.env.HIDE || '', process.env.FX || '1', process.env.HQ || '0', process.env.BLOOM || '']);
  await page.goto('file://' + path.resolve(process.cwd(), process.env.HTML || '/home/claude/work/jorm/jm/mini.html'));
  await page.waitForFunction(() => window.__pp || window.__mini, null, { timeout: 90000 });
  for (const MODE of MODES.split(',')) {
    const r = await page.evaluate(({ MODE, W, H, DPR }) => {
      const old = document.getElementById('jmcv'); if (old) old.remove();
      window.__JM_GL = 1; window.__NG_GL = 1; const G = window.JORM_GL; if (MODE === 'low' && window.__pp) { window.__pp.quickStart('Bot'); window.__pp.st.lowFx = true; }
      const cv = document.createElement('canvas'); cv.width = W * DPR; cv.height = H * DPR; cv.id = 'jmcv'; cv.style.cssText = `position:fixed;left:0;top:0;width:${W}px;height:${H}px;z-index:99999`; document.body.appendChild(cv);
      const c = cv.getContext('2d'); c.scale(DPR, DPR);
      const g = c.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#06122a'); g.addColorStop(0.6, '#050d1e'); g.addColorStop(1, '#030812'); c.fillStyle = g; c.fillRect(0, 0, W, H);
      const t0 = performance.now(); const ok = G.ensure(); const tb = performance.now() - t0;
      const lab = (x, y, s) => { c.fillStyle = '#D8ECFF'; c.font = '600 14px serif'; c.textAlign = 'center'; c.fillText(s, x, y); };
      const KT = +(window.__KT || 1), EV = [0, 1, 4, 7][KT], FX = window.__FX !== '0', F0 = G.FACE0, FN = ['', 'THE CELESTIAL SERPENT', 'THE ABYSSAL SOVEREIGN (L4)', 'THE ENDLESS OCEAN (L7)'];
      const S = (o, t) => Object.assign(G.idle(EV, t == null ? 1.3 : t), o || {});
      const shadow = (x, y, w) => { const gr = c.createRadialGradient(x, y, 0, x, y, w); gr.addColorStop(0, 'rgba(0,0,0,0.55)'); gr.addColorStop(1, 'rgba(0,0,0,0)'); c.save(); c.translate(x, y); c.scale(1, 0.3); c.translate(-x, -y); c.fillStyle = gr; c.beginPath(); c.arc(x, y, w, 0, 6.3); c.fill(); c.restore(); };
      const cells = [];
      if (MODE === 'one' || MODE === 'low') cells.push({ x: W / 2, y: H - 70, size: H * 0.62, S: S({}), n: 'JORMUNGANDR · ' + FN[KT] });
      else if (MODE === 'hero') cells.push({ x: W / 2, y: H - 50, size: H * 0.8, S: S({ lanternGlow: 0.8 }), n: 'JORMUNGANDR, THE WORLD SERPENT · ' + FN[KT] });
      else if (MODE === 'front') cells.push({ x: W / 2, y: H - 40, size: H * 0.82, S: S({ face: Math.PI / 2, faceFree: true, viewPitch: -0.62, lanternGlow: 0.8 }), n: '' });
      else if (MODE === 'forms') [1, 4, 7].forEach((ev, i) => cells.push({ x: W * (0.18 + i * 0.32), y: H - 70, size: H * 0.42, S: G.idle(ev, 1.3), n: FN[i + 1] }));
      else if (MODE === 'views') [[Math.PI / 2, 'FRONT', 0], [F0 + 0.6, '3/4', 0], [0, 'SIDE', 0], [-Math.PI / 2, 'REAR', 0], [Math.PI / 2, 'TOP', 0.95]].forEach(([f, n, vp], i) => cells.push({ x: W * (0.1 + i * 0.2), y: H - 120 - (vp ? 60 : 0), size: H * 0.3, S: S({ face: f, faceFree: true, viewPitch: vp }), n }));
      else if (MODE === 'poses') {
        const L = [['IDLE', {}], ['TIDAL LANCE (CHARGE)', { wingShape: 'beam', jaw: 0.9, throat: 1, neck: { reach: 0.6, pitch: 0.2 }, coil: 0.5, pressure: 4, glow: 0.5 }], ['AETHER CURRENT', { wingShape: 'vortex', coil: 0.2, spin: [3, -3, 3, -3, 3, -3, 3, -3], pressure: 6 }],
          ['COILING DELUGE (AERO)', { wingShape: 'aero', coil: 0.8, tailSwish: 1 }], ['WORLD BIND', { wingShape: 'spread', coil: 1, pressure: 8, glow: 0.6 }], ['CONTRACT', { wingShape: 'contract', coil: 1 }], ['FOLD', { wingShape: 'fold' }],
          ['SWEEP', { wingShape: 'sweep', head: { yaw: 0.6, pitch: -0.2 } }], ['ULT: REACTOR OPEN', { wingShape: 'ult', reactorOpen: 1, nucleusRise: 1.2, nucleusScale: 1.6, pressure: 8, glow: 1, lanternGlow: 1 }], ['OCEAN SOVEREIGNTY', { pressure: 8, sovereign: 1, glow: 0.8, lanternGlow: 1 }]];
        L.forEach(([n, o], i) => cells.push({ x: W * (0.1 + (i % 5) * 0.2), y: i < 5 ? H * 0.47 : H * 0.96, size: W * 0.085, S: S(o), n, sim: true }));
      } else if (MODE === 'reactor') [[{}, 'CLOSED'], [{ reactorOpen: 0.5, pressure: 4 }, 'PRESSURE (OPENING)'], [{ reactorOpen: 1, nucleusRise: 0.5, nucleusScale: 1.3, glow: 1 }, 'OPEN, NUCLEUS RISING']].forEach(([o, n], i) => cells.push({ fx: W * (0.17 + i * 0.33), fy: H * 0.5, size: 1900, S: S(Object.assign({ face: Math.PI / 2, faceFree: true }, o)), n: 'THE HEART OF THE ENDLESS OCEAN · ' + n, focus: 'reactor', sim: true }));
      else if (MODE === 'head') [[Math.PI / 2, 'HEAD FRONT', 0], [Math.PI / 2 - 0.9, 'HEAD 3/4 (JAW OPEN)', 1], [-0.1, 'HEAD SIDE', 0.4]].forEach(([f, n, j], i) => cells.push({ fx: W * (0.17 + i * 0.33), fy: H * 0.5, size: 1500, S: S({ face: f, faceFree: true, jaw: j, throat: j }), n, focus: 'head', sim: true }));
      else if (MODE === 'wing') cells.push({ fx: W * 0.5, fy: H * 0.5, size: 1400, S: S({ face: Math.PI / 2, faceFree: true, pressure: 3 }), n: 'WINGS: CELESTIAL, HORIZON, ABYSSAL, SERAPHIC (TURBINES LIT BY PRESSURE 3)', focus: 'laurel', clipW: 1 });
      else if (MODE === 'mech') { const L = [['REST', {}], ['ACCELERATING', { accel: 1, speed: 1 }], ['BRAKING', { accel: -1, speed: 0.3 }], ['TURNING', { turn: 1, speed: 0.7, bank: 0.6 }], ['MACHINE + PLATES', { machine: 1, plates: 1, coil: 0.6 }],
          ['CREST + FACE + JAW', { crest: 1, facePlates: 1, jaw: 0.8, throat: 0.6 }], ['CHARGE > MOUTH 0.6', { charge: 0.6, chargeTo: 'mouth', chargeLevel: 1 }], ['CHARGE > WINGS 0.9', { charge: 0.9, chargeTo: 'wings', chargeLevel: 1 }], ['FEATHERS fRot/fCurl', { fRot: [1, 1, 1, 1, 1, 1, 1, 1], fCurl: [1, 1, 1, 1, 1, 1, 1, 1] }], ['FEATHERS fFold', { fFold: [1, 1, 0.7, 0.7, 1, 1, 1, 1] }]];
        L.forEach(([n, o], i) => cells.push({ x: W * (0.1 + (i % 5) * 0.2), y: i < 5 ? H * 0.47 : H * 0.96, size: W * 0.085, S: S(o), n, sim: true })); }
      else if (MODE === 'brake') [[{}, 'REST'], [{ accel: -1, speed: 0.3 }, 'BRAKING'], [{ turn: 1, speed: 0.7, bank: 0.6 }, 'TURNING']].forEach(([o, n], i) => cells.push({ x: W * (0.17 + i * 0.33), y: H - 80, size: H * 0.36, S: S(o), n, sim: true }));
      else if (MODE === 'charge') [[{ charge: 0.55, chargeTo: 'mouth', chargeLevel: 1 }, 'CHARGE > MOUTH 0.55'], [{ charge: 0.8, chargeTo: 'wings', chargeLevel: 1, machine: 1 }, 'CHARGE > WINGS 0.8 + MACHINE'], [{ charge: 1, chargeTo: 'mouth', chargeLevel: 1, jaw: 0.9, crest: 1 }, 'CHARGED: MOUTH LIT, JAW, CREST']].forEach(([o, n], i) => cells.push({ fx: W * (0.17 + i * 0.33), fy: H * 0.5, size: 900, S: S(Object.assign({ face: Math.PI / 2, faceFree: true }, o)), n, focus: 'laurel', sim: true }));
      else if (MODE === 'body') [['mid', 'BODY (MIDDLE)'], ['tail', 'TAIL'], ['wtip', 'WING (HORIZON ELBOW)']].forEach(([f, n], i) => cells.push({ fx: W * (0.17 + i * 0.33), fy: H * 0.5, size: 1700, S: S({ face: Math.PI / 2 + 0.3, faceFree: true, plates: 0.4 }), n, focus: f, sim: true }));
      else if (MODE === 'enter') [0.1, 0.25, 0.4, 0.55, 0.7, 0.85, 1].forEach((e, i) => cells.push({ x: 110 + i * 212, y: H * 0.75, size: 170, S: S({ enter: e }), n: 'ENTER ' + e }));
      else if (MODE === 'dissolve') [0, 0.3, 0.55, 0.8, 0.95].forEach((e, i) => cells.push({ x: 160 + i * 295, y: H * 0.75, size: 220, S: S({ dissolve: e }), n: 'DISSOLVE ' + e }));
      if (MODE === 'fight') { c.fillStyle = '#4A4258'; c.fillRect(0, 0, W, H); for (let i = 0; i < 40; i++) { c.fillStyle = i % 2 ? '#3E3850' : '#544C62'; c.fillRect((i * 97) % W, (i * 53) % H, 60, 60); }
        window.__GB_GL = 1; const GB = window.GABRIEL_GL; if (GB) GB.ensure(true);
        [[1, 'JORM L1'], [4, 'JORM L4'], [7, 'JORM L7']].forEach(([ev, n], i) => { const S1 = G.idle(ev, 1.3), x = 170 + i * 330, y = H * 0.55, o = G.draw(c, x, y, 146, S1, { tile: 56, still: true, lod: true, bloom: 0.33 }); lab(x, y + 30, n + ' ' + G.STATS.tris + ' tris ' + G.STATS.calls + ' calls'); });
        if (GB) { const S2 = GB.idle(7, 1.3), x = W - 170, y = H * 0.55; GB.draw(c, x, y, 146, S2, { tile: 56, still: true, lod: true, bloom: 0.33 }); lab(x, y + 30, 'GABRIEL L7'); } }
      if (MODE === 'jspose') { const PP = [[0,0,3.22],[0.18,0.09,3.16],[0.27,-0.1,3.12],[0.42,-0.24,3.08],[0.53,-0.42,3.02],[0.6,-0.61,2.97],[0.64,-0.81,2.9],[0.65,-1.01,2.83],[0.62,-1.21,2.76],[0.56,-1.4,2.68],[0.48,-1.58,2.6],[0.38,-1.74,2.52],[0.25,-1.89,2.43],[0.14,-2.03,2.31],[-0.07,-2.06,2.33],[-0.05,-2.19,2.17],[-0.25,-2.24,2.12],[-0.42,-2.31,2.02],[-0.61,-2.35,1.93],[-0.8,-2.36,1.84],[-1,-2.34,1.75],[-1.19,-2.29,1.67],[-1.37,-2.21,1.6],[-1.55,-2.1,1.56],[-1.72,-1.98,1.53],[-1.9,-1.86,1.51],[-2.08,-1.76,1.46],[-2.26,-1.68,1.38]];
        [[{}, 'REST (OWN COIL)'], [{ fly: 3.22, path: PP, pathMix: 1, wSweep: [-0.15, -0.15, -0.14, -0.14, -0.14, -0.14, -0.14, -0.14], wLift: [0.18, -0.19, 0.19, -0.19, 0.2, -0.2, 0.2, -0.2], face: 1.63, wx: 0, wy: 0 }, "JA'S IDLE POSE (L7)"]].forEach(([o, n], i) => { const S1 = Object.assign(G.idle(7, 1.3), o); for (let f = 0; f < 60; f++) { S1.t = 1 + f / 60; G.solve(0, 0, 220, S1, { tile: 220 / 3.1 }); } const x = W * (0.27 + i * 0.46), y = H - 60; const r0 = G.draw(c, x, y, 220, S1, { tile: 220 / 3.1, lod: true, bloom: 0.5 }); lab(x, y + 26, n); }); }
      if (MODE === 'ground') { c.fillStyle = '#4A4258'; c.fillRect(0, 0, W, H); for (let i = 0; i < 60; i++) { c.fillStyle = i % 2 ? '#3E3850' : '#544C62'; c.fillRect((i * 97) % W, (i * 53) % H, 60, 60); }   // (v499 JM: the grounded pose at fight size)
        [[{}, 'v499 GROUNDED REST (wings part-folded)'], [{ wingShape: 'beam', wingMix: 1, ground: 1 }, 'v499 BIG ATTACK, GROUNDED (wings open)'], [{ ground: 0, face: 1.0 }, 'v499 TRAVELLING (ground 0)']].forEach(([o, n], i) => { const S1 = Object.assign(G.idle(7, 1.3), { wx: 0, wy: 0, face: 1.2 }, o); for (let f = 0; f < 90; f++) { S1.t = 1 + f / 60; G.solve(0, 0, 220, S1, { tile: 220 / 3.1 }); } const x = W * (0.18 + i * 0.32), y = H * 0.78; G.draw(c, x, y, 400, S1, { tile: 400 / 3.1, lod: true, bloom: 0 }); lab(x, y + 60, n + ' ' + G.STATS.tris + ' tris ' + G.STATS.calls + ' calls'); }); }
      if (MODE === 'glowtest' && window.__pp) { c.fillStyle = '#4A4258'; c.fillRect(0, 0, W, H); const AA = window.__pp.AnimaArt; [[{}, 'IN-FIGHT (inst) WITH GLOWS'], [{ light: false }, 'IN-FIGHT (inst) light:false']].forEach(([o, n], i) => { const x = W * (0.27 + i * 0.46), y = H - 60, inst = { jmS: G.idle(7, 1.3) }; AA.draw(c, 'aquarius', 3, x, y, 300, 1.3, Object.assign({ inst, tile: 300 / 3.1 }, o)); lab(x, y + 26, n + ' ' + !!inst.jmOut); }); }
      const res = [];
      for (const C of cells) {
        let x = C.x, y = C.y; const S1 = C.S;
        if (C.sim) { for (let f = 0; f < 60; f++) { S1.t = 1 + f / 60; G.solve(0, 0, C.size, S1, { tile: 70 }); } }
        if (!C.focus && G.SCALE) C.size /= G.SCALE;   // (v496: the model is 1.2x at a given size: the studio frames it as before)
        if (C.focus) { const S2 = Object.assign({}, C.S); delete S2._jm; const o0 = G.solve(0, 0, C.size, S2, { still: true, tile: 70 }); const a = C.focus === 'mid' ? o0.body[Math.floor(o0.nB * 0.35)] : C.focus === 'tail' ? o0.body[Math.floor(o0.nB * 0.85)] : C.focus === 'wtip' ? o0.wMid[2] : o0[C.focus]; x = C.fx - a.x; y = C.fy - a.y; c.save(); c.beginPath(); const cw2 = C.clipW || 0.32; c.rect(C.fx - W * cw2 / 2, 0, W * cw2, H); c.clip(); }
        else shadow(x, y, C.size * 0.5);
        const t1 = performance.now(); const o = G.draw(c, x, y, C.size, S1, { still: !C.sim, hide: window.__HIDE, tile: 70, full: true, bloom: window.__BLOOM == null || window.__BLOOM === '' ? undefined : +window.__BLOOM });
        const lr = o && FX ? G.lights(c, o, S1, 1) : null;
        if (C.focus) c.restore();
        res.push({ lights: lr, n: C.n, ms: Math.round(performance.now() - t1), ok: !!o, items: G.STATS.items, tris: G.STATS.tris, calls: G.STATS.calls, passes: G.STATS.passes, batches: G.STATS.batches });
        lab(C.focus ? C.fx : x, C.focus ? H - 30 : y + 26, C.n);
      }
      if (MODE === 'spectral') { const S2 = S({ wingShape: 'ult', jaw: 0.5 }); const a = G.drawSpectral(c, W / 2, H - 80, H * 0.6, S2, { still: true }); lab(W / 2, H - 30, 'THE SPECTRAL SERPENT · ' + (a ? 'ok' : 'null')); res.push(Object.assign({}, G.STATS)); }
      if (MODE === 'parts') { G.drawParts(c, [{ m: 'ring', X: 200, Y: 300, s: 90, g: 0.6, t: 0.3 }, { m: 'turbine', X: 480, Y: 300, s: 90, g: 1, t: 0.5 }, { m: 'lantern', X: 760, Y: 220, s: 80, g: 1 }, { m: 'nucleus', X: 1050, Y: 300, s: 80, g: 1 }, { m: 'blade', X: 300, Y: 700, s: 160, tilt: -1.2 }, { m: 'crystal', X: 650, Y: 700, s: 160, tilt: -1.2 }, { m: 'frag', X: 1000, Y: 700, s: 120 }]); }
      if (MODE === 'portrait' && window.__pp) { const AP = window.__pp.AnimaPortrait; [1, 2, 3].forEach((k, i) => { const cvp = AP.canvas('aquarius', k, 440, 285); c.drawImage(cvp, 30 + i * 485, 120, 440, 285); lab(250 + i * 485, 430, 'PORTRAIT · FORM ' + k); });
        const AA = window.__pp.AnimaArt; [1, 2, 3].forEach((k, i) => { const u = AA.picture('aquarius', k, 160), im = new Image(); im.src = u; c.drawImage(AA.still ? AA.still('aquarius', k, 160) : im, 170 + i * 485, 520, 208, 208); lab(270 + i * 485, 760, 'COLLECTION PICTURE · FORM ' + k); }); }
      if (MODE === 'nogl' && window.__pp) { window.__JM_GL = 0; const AA = window.__pp.AnimaArt; [1, 2, 3].forEach((k, i) => { const x = W * (0.18 + i * 0.32), y = H * 0.6; shadow(x, y, 120); AA.draw(c, 'aquarius', k, x, y, 300, 1.3, {}); lab(x, y + 26, 'NO GL · FORM ' + k); }); }
      return { ok, tb: Math.round(tb), nv: G.nv, nt: G.nt, ntL: G.ntL, res };
    }, { MODE, W, H, DPR });
    const OUT = MODES.includes(',') ? OUT0.replace(/\.png$/, '-' + MODE + '.png') : OUT0;
    await page.screenshot({ path: OUT });
    console.log(MODE, JSON.stringify(r));
  }
  console.log('errors', JSON.stringify(errors.filter(e => !/GPU stall|TUNNEL/.test(e)).slice(0, 6)));
  await browser.close();
})();
