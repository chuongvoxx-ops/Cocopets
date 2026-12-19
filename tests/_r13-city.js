// (R13 Fear city) the folded city behind Fear's walks: the backdrop alone at four camera rolls (STUDIO), then in the stage on the floor,
// mid-flight through a well, on the ceiling and on a wall; the city's stats, its memory and the frame's cost
// HTML=... OUT=... [NOGL=1] [LOW=1] [NOCITY=1] [NOSTUDIO=1] [NOGAME=1] [DPR=1] node tests/_r13-city.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13city'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const VW = +(process.env.VW || 390), VH = +(process.env.VH || 844);
  const page = await b.newPage({ viewport: { width: VW, height: VH }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|CITY|scene/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(o => { window.__R13_GL = o.nogl ? 0 : 1; window.__R13_NOBUDGET = 1; if (o.nocity) window.__R13_CITY = 0; }, { nogl: !!process.env.NOGL, nocity: !!process.env.NOCITY });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 1; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  await M(() => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 1; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 1); });
  const t0 = Date.now();
  for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
  console.log('load s', ((Date.now() - t0) / 1000).toFixed(1), JSON.stringify(await M(() => window.R13_FEAR_CITY ? (({ done, step, steps, bakeMs, gl, flat, mb, q, D0, rings, log }) => ({ done, step, steps, bakeMs: Math.round(bakeMs), gl, flat, mb, q, D0, rings, log }))(window.R13_FEAR_CITY.stats) : null)));
  await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; if (D.explored) D.explored.fill(1); if (D.revealAll) D.revealAll(); });
  await run(1.0);
  // (WAITGL=1, the full build: wait for the GPU's program (10-30 min on a software rasteriser) and the city made with it)
  if (process.env.WAITGL) { const tw = Date.now(); for (let k = 0; k < 2400; k++) { const r = await M(() => { const K = window.R13_FEAR_SCENE.kit, S = window.R13_FEAR_CITY.stats; return { gl: K.glBase(), key: S.key, done: S.done }; }); if (r.gl && r.done && /\|g$/.test(r.key)) break; if (k % 60 === 0) console.log('waitgl', k, JSON.stringify(r)); await run(1.0); }
    console.log('waitgl s', ((Date.now() - tw) / 1000).toFixed(0)); await run(1.0); }
  // the backdrop alone, at four rolls (a canvas over the page: what every gap looks through)
  if (!process.env.NOSTUDIO) for (const [n, a, dx, dy] of [['studio-floor', 0, 0, 0], ['studio-wall', Math.PI / 2, 0, 0], ['studio-ceiling', Math.PI, 0, 0], ['studio-mid', Math.PI * 0.3, 0, 0], ['studio-moved', 0, 7, -5]]) {
    const r = await M(([a, dx, dy]) => { const D = window.__pp.arc.game._dbg, W = window.__pp.arc.W || innerWidth, H = window.__pp.arc.H || innerHeight; let cv = document.getElementById('__cityStudio'); if (!cv) { cv = document.createElement('canvas'); cv.id = '__cityStudio'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none'; document.body.appendChild(cv); }
      const k = devicePixelRatio || 1; cv.width = W * k; cv.height = H * k; cv.style.width = W + 'px'; cv.style.height = H + 'px'; const c = cv.getContext('2d'); c.setTransform(k, 0, 0, k, 0, 0); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      c.translate(W / 2, H / 2); c.rotate(-a); c.translate(-W / 2, -H / 2); const T = (window.R13_FEAR_SCENE.live ? window.R13_FEAR_SCENE.live.X.Tz() : 48), cx = D.me.x + dx, cy = D.me.y + dy; const t0 = performance.now();
      window.GAP_EXT.r13dusk.back(c, { W, H, t: D.g.t, wx: cx * T, wy: cy * T, T, camX: cx, camY: cy, k }); const ms = performance.now() - t0; return { ms: +ms.toFixed(1) }; }, [a, dx, dy]);
    await snap(n); console.log(n, JSON.stringify(r)); }
  await M(() => { const cv = document.getElementById('__cityStudio'); if (cv) cv.remove(); });
  if (!process.env.NOGAME) {
    // in the stage: the floor, mid-flight through a well, the ceiling (the inverted market), a wall (the cliff face)
    const at = async (x, y, n, secs) => { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 9 && !m.boss) { m.hp = 0; m.dead = true; } }, [x, y]); await run(secs || 1.6);
      const p = await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(2), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1) }; }); await snap(n); console.log(n, JSON.stringify(p)); };
    // (the spots with the most of the city in view: for each surface (floor, either wall, ceiling) the walkable tile whose screen
    // (turned to that surface) shows the most gap)
    const best = await M(() => { const D = window.__pp.arc.game._dbg, M = D.M, G = M.G, MW = M.MW, MH = M.MH, R = D.RIFT, T = window.R13_FEAR_SCENE.live.X.Tz(), hw = window.__pp.arc.W / 2 / T, hh = window.__pp.arc.H / 2 / T, out = {};
      for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const v = G[y * MW + x]; if (v === 2 || v === 0) continue; const a = R && R.surfAt ? R.surfAt(x + 0.5, y + 0.5) || 0 : 0, q = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4, rx = q % 2 ? hh : hw, ry = q % 2 ? hw : hh;
        let n = 0, gp = 0; for (let j = -Math.floor(ry * 0.8); j <= ry * 0.8; j += 1) for (let i = -Math.floor(rx * 0.85); i <= rx * 0.85; i += 1) { const X = x + i, Y = y + j; n++; if (X < 0 || Y < 0 || X >= MW || Y >= MH || G[Y * MW + X] === 2) gp++; }
        const f = gp / n; if (f < 0.75 && (!out[q] || f > out[q].f)) out[q] = { x: x + 0.5, y: y + 0.5, f: +f.toFixed(2) }; } return out; });
    console.log('best', JSON.stringify(best));
    const named = { 0: 'floor', 1: 'wall', 2: 'ceiling', 3: 'wall2' };
    const list = (process.env.SPOTS || '').split(';').filter(Boolean).map(s => { const [n, p] = s.split(':'); const [x, y] = p.split(',').map(Number); return [n, x, y]; });
    if (!process.env.SPOTS) for (const q in best) list.push([named[q], best[q].x, best[q].y]);
    for (const [n, x, y] of list) await at(x, y, n);
    // mid-flight through a well (as tests/_r13-roll.js)
    for (const w of ['a', 'c']) { await M(m => { const D = window.__pp.arc.game._dbg, q = D.M.marks[m] && D.M.marks[m][0]; if (q) { D.me.x = q.x; D.me.y = q.y; } }, w); await run(0.12); await M(() => window.__pp.arc.game.key('jump', true));   /* (R13 TV: a fresh Jump press (TRAVERSE) launches; touching does not) */ 
      for (let i = 0; i < 5; i++) { await run(0.22); if (i === 2 || i === 4) { const p = await M(() => { const D = window.__pp.arc.game._dbg; return { roll: +D.g.roll.a.toFixed(2) }; }); await snap(`mid-${w}${i}`); console.log(`mid-${w}${i}`, JSON.stringify(p)); } } await run(1.2); await snap(`land-${w}`); }
    // the frame's cost: the backdrop's share (60 frames, the city on and off)
    const perf = () => M(async () => { const D = window.__pp.arc.game._dbg; D.me.x = 66; D.me.y = 31; const ts = []; D.g.prof = {}; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } const P = D.g.prof; D.g.prof = null; ts.sort((a, b) => a - b); const pr = {}; for (const k in P) pr[k] = +(P[k] / 60).toFixed(2); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1), prof: pr }; });
    const back = () => M(() => { const D = window.__pp.arc.game._dbg, W = window.__pp.arc.W || innerWidth, H = window.__pp.arc.H || innerHeight, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'), T = (window.R13_FEAR_SCENE.live ? window.R13_FEAR_SCENE.live.X.Tz() : 48); const ts = [];
      for (let i = 0; i < 30; i++) { const t0 = performance.now(); window.GAP_EXT.r13dusk.back(c, { W, H, t: i * 0.016, wx: (D.me.x + i * 0.05) * T, wy: D.me.y * T, T, camX: D.me.x, camY: D.me.y, k: 1 }); c.getImageData(0, 0, 1, 1); ts.push(performance.now() - t0); } ts.sort((a, b) => a - b); return +ts[15].toFixed(2); });
    await run(1.0); console.log('perf city', JSON.stringify(await perf()), 'back ms', await back());
    await M(() => { window.__R13_CITY = 0; }); await run(0.5); console.log('perf nocity', JSON.stringify(await perf()), 'back ms', await back()); await M(() => { window.__R13_CITY = 1; });
  }
  console.log('stats', JSON.stringify(await M(() => window.R13_FEAR_CITY ? (({ done, bakeMs, gl, flat, mb, peakPx, q, D0, rings, frames, drawn, towers, strips, keys }) => ({ done, bakeMs: Math.round(bakeMs), gl, flat, mb, peakPx, q, D0, rings, frames, drawn, towers, strips, keys }))(window.R13_FEAR_CITY.stats) : null)));
  console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
