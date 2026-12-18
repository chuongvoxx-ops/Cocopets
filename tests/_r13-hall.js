// (R13 HN) the Hall of Three Doors as a neon city (20zzm1 R13_HALL): the hall from the gameplay camera on first entry (the start, the
// die, the doors), all six die outcomes (the pips, opposite faces adding to seven, the settled face = the saved roll, one pulse to
// the opened door), the returns after each guardian (cleared doors showing their arenas, the next door open), the third return (the
// skyline dims as the die opens into the launch ring) and the jump toward Cthulhu; the frame's cost with the city on and off.
// Runs on the base build too (TAG=before: what R13_HALL is not there for is skipped).
// HTML=... OUT=... TAG=after [GL=1] [LOW=1] [DPR=1] [VW=390 VH=844] node tests/_r13-hall.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13hall', TAG = process.env.TAG || 'after', GLW = !!process.env.GL; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: +(process.env.VW || 390), height: +(process.env.VH || 844) }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|HALL|GLM/i.test(t)) console.log('console', t.slice(0, 300)); } });
  await page.addInitScript(gl => { window.__R13_GL = gl ? 1 : 0; window.__R13_NOBUDGET = 1; }, !!process.env.GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(low => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; if (low) P.st.lowFx = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; }, !!process.env.LOW);
  const snap = async (n, clip) => { await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0, clip }); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const hall = async r13 => { await M(r => { const P = window.__pp; P.riftState().r13 = r; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 0; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 0); }, r13);
    const t0 = Date.now(); for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    const load = (Date.now() - t0) / 1000; await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
    // (the city, the dais and the doors made: wait for them, up to a while, as a player would on the loading screen)
    for (let k = 0; k < (GLW ? 1800 : 120); k++) { const r = await M(glw => { const H = window.R13_HALL; if (!H || !H.live) return true; const S = H.stats; return S.city && (glw ? S.gl && S.daisDone && /\|g$/.test(S.cityKey) : (!S.gl || S.daisDone)); }, GLW); if (r) break; await run(0.5); }
    await run(1.2); await M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); return load; };
  const at = async (x, y, secs) => { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; }, [x, y]); await run(secs || 1.0); };
  const res = { tag: TAG };
  const has = await M(() => !!window.R13_HALL);
  const PO = !!process.env.PERFONLY;   // (PERFONLY=1: only the frame's cost, e.g. at a desktop size VW=1280 VH=800)
  if (!PO) {
  // 1. first entry: a fresh run, the gameplay camera at the start, beside the die, at the doors
  res.load = await hall({ run: 0, die: 0, done: '' });
  res.first = await M(() => { const D = window.__pp.arc.game._dbg, H = window.R13_HALL; return { me: [+D.me.x.toFixed(1), +D.me.y.toFixed(1)], goal: D.RIFT.goal(), gap: window.__pp.BIOMES.r13hall.gap, hall: H ? (({ live, gl, city, daisDone, mb, gl: g2, flat, towers, strips, dais, doors }) => ({ live, gl, city, daisDone, mb, flat, towers, strips, dais, doors }))(H.stats) : null }; });
  await snap('first-start'); await at(16.5, 20.2, 1.2); await snap('first-die'); await at(16.5, 9.6, 1.2); await snap('first-doors'); await at(9, 12, 1.0); await snap('first-west'); await at(27.5, 17.5, 1.0); await snap('first-east');
  // 2. the six outcomes: a fresh roll each time (Math.random held so the die shows f), the pet beside the die
  if (has) { res.faces = await M(() => window.R13_HALL.test.faces());
    const opp = {}; for (const f of res.faces) { const o = res.faces.find(q => q.n[0] === -f.n[0] && q.n[1] === -f.n[1] && q.n[2] === -f.n[2]); opp[f.v] = o ? f.v + o.v : 0; } res.opposite7 = Object.values(opp).every(v => v === 7); res.pipsOk = res.faces.every(f => f.pips === f.v);
    res.rolls = {};
    for (let f = 1; f <= 6; f++) {
      await M(f => { const P = window.__pp, H = window.R13_HALL, S = H.live.S, D = P.arc.game._dbg, R = P.riftState().r13; R.die = 0; R.done = ''; S.rollT = -1; S.opened = null; H.live.seenOpen = null; const o = D.RIFT.objs.find(q => q.label === '' && q.use && q.r === 1.7) || D.RIFT.objs.find(q => q.use && q.r === 1.7); if (o) { o.label = 'Roll the die'; o.used = false; o.ch = 0; }
        window.__rnd0 = Math.random; Math.random = () => (f - 1) / 6 + 0.02; D.me.x = 16.5; D.me.y = 19.3; D.me.vx = D.me.vy = 0; }, f);
      await run(1.0); await M(() => { if (window.__rnd0) { Math.random = window.__rnd0; window.__rnd0 = null; } }); await run(0.4); await snap(`roll${f}-tumble`, { x: 95, y: 170, width: 200, height: 260 });
      await run(1.6); const r = await M(() => { const P = window.__pp, H = window.R13_HALL, S = H.live.S, R = P.riftState().r13, D = P.arc.game._dbg; return { saved: R.die, face: S.face, top: H.test.topFace(S.M), opened: S.opened, pulse: H.stats.pulse, goal: D.RIFT.goal(), exit: D.RIFT.exit ? [D.RIFT.exit.x, D.RIFT.exit.y] : null }; });
      await snap(`roll${f}-settled`); await snap(`roll${f}-die`, { x: 95, y: 170, width: 200, height: 260 }); res.rolls[f] = r; console.log('roll', f, JSON.stringify(r)); }
    res.rollsOk = Object.entries(res.rolls).every(([f, r]) => r.saved === +f && r.face === +f && r.top === +f && !!r.opened);
    // the pulse on its way to the opened door (a fresh roll of 1: Fear)
    await M(() => { const P = window.__pp, H = window.R13_HALL, S = H.live.S, D = P.arc.game._dbg, R = P.riftState().r13; R.die = 0; R.done = ''; S.rollT = -1; S.opened = null; H.live.seenOpen = null; const o = D.RIFT.objs.find(q => q.use && q.r === 1.7); if (o) { o.label = 'Roll the die'; o.used = false; o.ch = 0; } window.__rnd0 = Math.random; Math.random = () => 0.02; D.me.x = 16.5; D.me.y = 19.3; });
    await run(1.0); await M(() => { Math.random = window.__rnd0; }); await run(1.25); await at(12.5, 15.5, 0.0); await run(0.9); await snap('pulse-mid'); await run(0.9); await snap('pulse-arrive'); }
  // 3. the returns after each guardian (die 1: Fear, Love, Sadness): the cleared doors, the next one open
  for (const [n, done] of [['return1', 'f'], ['return2', 'fl']]) { await hall({ run: 1, die: 1, done }); await at(16.5, 9.6, 1.4); await snap(n + '-doors');
    res[n] = await M(() => { const D = window.__pp.arc.game._dbg; return { goal: D.RIFT.goal(), exit: D.RIFT.exit ? [D.RIFT.exit.x, D.RIFT.exit.y] : null, r13: window.__pp.riftState().r13 }; }); }
  // 4. the third return: the die opens into the launch ring and the skyline dims; then the jump toward Cthulhu
  await hall({ run: 1, die: 1, done: 'fls' }); await at(16.5, 20.5, 0.3); await snap('return3-start'); await run(4.5); await snap('return3-ring');
  res.return3 = await M(() => { const D = window.__pp.arc.game._dbg, H = window.R13_HALL; return { goal: D.RIFT.goal(), dim: H && H.live ? +H.live.dim().toFixed(2) : null, die: window.__pp.riftState().r13.die }; });
  await at(16.5, 9.6, 0.8); await snap('return3-doors'); await at(16.5, 17.7, 0.2); await run(0.9); await snap('return3-jump');
  await run(2.0); res.jump = await M(() => ({ state: window.__pp.arc.state, won: !!(window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.won), r13: window.__pp.riftState().r13 }));
  }
  // 5. the frame's cost: the hall with the city on and off (60 frames each, beside the rim with the most city in view)
  await hall({ run: 1, die: 1, done: 'f' }); await at(16.5, 27.0, 1.0); await snap('perf-view');
  const perf = () => M(async () => { const D = window.__pp.arc.game._dbg, ts = []; D.g.prof = {}; let last = performance.now(); for (let i = 0; i < 60; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } const Pf = D.g.prof; D.g.prof = null; ts.sort((a, b) => a - b); const pr = {}; for (const k in Pf) pr[k] = +(Pf[k] / 60).toFixed(2); return { med: +ts[30].toFixed(1), p90: +ts[54].toFixed(1), prof: pr, back: window.R13_HALL ? +window.R13_HALL.stats.backMs.toFixed(2) : null }; });
  res.perfOn = await perf(); await M(() => { window.__R13_CITY = 0; }); await run(0.3); res.perfOff = await perf(); await M(() => { window.__R13_CITY = 1; });
  res.stats = await M(() => window.R13_HALL ? (({ gl, flat, bakeMs, dais, daisPx, die, dieCache, doors, towers, strips, mb, rings, frames, pulse }) => ({ gl, flat, bakeMs: Math.round(bakeMs), dais, daisPx, die, dieCache, doors, towers, strips, mb, rings, frames, pulse }))(window.R13_HALL.stats) : null);
  console.log(JSON.stringify(res));
  const bad = has && !PO ? [res.opposite7, res.pipsOk, res.rollsOk].filter(v => !v).length : 0;
  console.log('errors', errors.length, errors.slice(0, 6)); console.log('bad', bad); await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
