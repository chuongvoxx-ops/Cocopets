// (R13 AU) the auroras (20zzm1a R13_AURORA): each of Rift 13's three dungeons with its moving aurora, the backdrop alone at three
// camera rolls (the floor, a wall, a ceiling: world-anchored, coherent) and in the stage with the pet on its floor, a wall and a
// ceiling; the aurora's cost (its share of the backdrop) and a still check (reduced motion: nothing moves)
// HTML=... OUT=... [GL=1] [LOW=1] [STAGES=1,2,3] [NOGAME=1] node tests/_r13-aurora.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13aurora'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|AURORA/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(gl => { window.__R13_GL = gl ? 1 : 0; window.__R13_NOBUDGET = 1; }, !!process.env.GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; }, !!process.env.LOW);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
    await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) m.frozen = 1e9; }); await run(1.0); };
  const GAP = { 1: 'r13dusk', 2: 'r13evermore', 3: 'r13lake' }, NAME = { 1: 'fear', 2: 'love', 3: 'sad' }, res = {};
  // the backdrop alone into a canvas over the page, turned as the camera turns (a = the camera's roll); aurora on or off
  const studio = (st, a, on, dt) => M(([gap, a, on, dt]) => { const D = window.__pp.arc.game._dbg, W = window.__pp.arc.W || innerWidth, H = window.__pp.arc.H || innerHeight; let cv = document.getElementById('__auStudio'); if (!cv) { cv = document.createElement('canvas'); cv.id = '__auStudio'; cv.style.cssText = 'position:fixed;left:0;top:0;z-index:99999;pointer-events:none'; document.body.appendChild(cv); }
    cv.width = W; cv.height = H; cv.style.width = W + 'px'; cv.style.height = H + 'px'; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
    c.translate(W / 2, H / 2); c.rotate(-a); c.translate(-W / 2, -H / 2); const T = 48, cx = D.me.x, cy = D.me.y; window.__R13_AURORA = on ? 1 : 0; const t0 = performance.now();
    window.GAP_EXT[gap].back(c, { W, H, t: D.g.t + (dt || 0), wx: cx * T, wy: cy * T, T, camX: cx, camY: cy, k: 1 }); c.getImageData(0, 0, 1, 1); const ms = performance.now() - t0; window.__R13_AURORA = 1;
    return { ms: +ms.toFixed(1), au: window.R13_AURORA ? (({ slices, ms, last }) => ({ slices, ms: +ms.toFixed(2), last }))(window.R13_AURORA.stats) : null }; }, [GAP[st], a, on, dt]);
  const shot = () => M(() => { const cv = document.getElementById('__auStudio'); return cv ? cv.toDataURL('image/png').length : 0; });
  const stages = (process.env.STAGES || '1,2,3').split(',').map(Number);
  for (const st of stages) { const n = NAME[st]; res[n] = {}; await stage(st);
    for (const [tag, a] of [['floor', 0], ['wall', Math.PI / 2], ['ceiling', Math.PI]]) { res[n]['studio-' + tag] = await studio(st, a, true); await snap(`${n}-studio-${tag}`); }
    res[n]['studio-off'] = await studio(st, 0, false); await snap(`${n}-studio-off`);
    // (the ripple travels: the aurora alone at two moments 1.5 s apart differs; with reduced motion it does not)
    const alone = (st, dt) => M(([n, dt]) => { const W = 390, H = 844, cv = document.createElement('canvas'); cv.width = W; cv.height = H; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, W, H);
      window.R13_AURORA.draw(c, { W, H, T: 48, t: 10 + dt, wx: 0, wy: 0 }, n); const d = c.getImageData(0, 0, W, H).data; let s = 0; for (let i = 0; i < d.length; i += 16) s += d[i] + d[i + 1] * 3 + d[i + 2] * 7; return s; }, [NAME[st], dt]);
    const p0 = await alone(st, 0), p1 = await alone(st, 1.5);
    await M(() => { window.__R13_STILL = 1; });
    const q0 = await alone(st, 0), q1 = await alone(st, 1.5);
    await M(() => { window.__R13_STILL = 0; });
    res[n].moves = p0 !== p1; res[n].stillWhenReduced = q0 === q1; res[n].lit = p0 > 0;
    await M(() => { const cv = document.getElementById('__auStudio'); if (cv) cv.remove(); });
    if (!process.env.NOGAME) {
      // in the stage: the walkable tile with the most gap in view on each surface (floor, wall, ceiling)
      const best = await M(() => { const D = window.__pp.arc.game._dbg, M = D.M, G = M.G, MW = M.MW, MH = M.MH, R = D.RIFT, T = 48, hw = window.__pp.arc.W / 2 / T, hh = window.__pp.arc.H / 2 / T, out = {};
        for (let y = 2; y < MH - 2; y++) for (let x = 2; x < MW - 2; x++) { const v = G[y * MW + x]; if (v === 2 || v === 0) continue; const a = R && R.surfAt ? R.surfAt(x + 0.5, y + 0.5) || 0 : 0, q = ((Math.round(a / (Math.PI / 2)) % 4) + 4) % 4, rx = q % 2 ? hh : hw, ry = q % 2 ? hw : hh;
          let k = 0, gp = 0; for (let j = -Math.floor(ry * 0.8); j <= ry * 0.8; j += 1) for (let i = -Math.floor(rx * 0.85); i <= rx * 0.85; i += 1) { const X = x + i, Y = y + j; k++; if (X < 0 || Y < 0 || X >= MW || Y >= MH || G[Y * MW + X] === 2) gp++; }
          const f = gp / k; if (f < 0.75 && (!out[q] || f > out[q].f)) out[q] = { x: x + 0.5, y: y + 0.5, f: +f.toFixed(2) }; } return out; });
      const named = { 0: 'floor', 1: 'wall', 2: 'ceiling', 3: 'wall2' };
      for (const q of ['0', '1', '3', '2']) { const p = best[q]; if (!p) continue; if (q === '3' && best['1']) continue;
        await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; for (const m of D.mons) if (Math.hypot(m.x - x, m.y - y) < 10 && !m.boss) { m.hp = 0; m.dead = true; } }, [p.x, p.y]); await run(1.8);
        const r = await M(() => { const D = window.__pp.arc.game._dbg, A = window.R13_AURORA.stats; return { roll: +D.g.roll.a.toFixed(2), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1), au: A.last, slices: A.slices, ms: +A.ms.toFixed(2) }; });
        res[n][named[q]] = r; await snap(`${n}-game-${named[q]}`); }
      // the frame with and without the aurora (60 frames each)
      const perf = () => M(async () => { const ts = []; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } ts.sort((a, b) => a - b); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1) }; });
      res[n].perfOn = await perf(); await M(() => { window.__R13_AURORA = 0; }); res[n].perfOff = await perf(); await M(() => { window.__R13_AURORA = 1; });
      res[n].auroraMs = await M(() => +window.R13_AURORA.stats.ms.toFixed(2)); }
    console.log(n, JSON.stringify(res[n])); }
  const bad = stages.filter(st => { const r = res[NAME[st]]; return !r.moves || !r.stillWhenReduced; }).length;
  console.log('errors', errors.length, errors.slice(0, 6)); console.log('bad', bad); await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
