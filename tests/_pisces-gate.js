// Gate 08, Pisces: The Silverline Basin rebuilt (20zj + 20zj1): the trial played by script (three rounds: stars, stars and frost,
// the golden knot), the hazards (eclipse eels, frost wedges), the moon gate, the checkpoint, the hand-off to PISCES_BOSS with the dais,
// the no-boss win, the 2D fallback. HTML=/tmp/x.html node tests/_pisces-gate.js (headless, 2D unless GL=1)
// GL=1 SHOTS=dir: GPU pictures of the trial and the dais (run on a stripped-shader copy) and the frame time on the phone viewport.
const { chromium } = require('/opt/npm-tools/node_modules/playwright'); const path = require('path'); const fs = require('fs');
let fails = 0; const ok = (c, s) => { console.log((c ? 'ok   ' : 'FAIL ') + s); if (!c) fails++; };
(async () => {
  const GL = process.env.GL === '1', ONLY = process.env.ONLY_SHOTS === '1', SHOTS = process.env.SHOTS || '', TAG = process.env.TAG || (GL ? 'gl' : '2d');
  if (SHOTS) fs.mkdirSync(SHOTS, { recursive: true });
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  if (GL) await page.addInitScript(() => { window.__PIS_GL = 1; window.__NG_GL = 1; window.__MOON_GL = 1; window.__PIS_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || '/tmp/pisgate.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 240000 }); await page.waitForTimeout(300);
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); if (P.closeSheet) P.closeSheet(); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; P.st.dun.god = false; P.st.energy = 100; P.st.dlv = 82; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon']) P.riftState().seals[id] = 1; P.st.dun.best = 120; });
  const M = (f, a) => page.evaluate(f, a);
  const start = async () => { await M(() => { const P = window.__pp; if (P.closeSheet) P.closeSheet(); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startGate('moon'); }); for (let i = 0; i < 80; i++) { const s = await M(() => window.__pp.arc.state); if (s === 'ready') break; if (i % 10 === 9) console.log('  (waiting: ' + s + ')', errors.slice(-2).join(' | ')); await page.waitForTimeout(1500); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 30000 }); await page.waitForTimeout(400); };
  const run = secs => M(async secs => { const D = window.__pp.arc.game._dbg; const t0 = performance.now(); while (performance.now() - t0 < secs * 1000) { await new Promise(r => requestAnimationFrame(r)); if (D && D.me && !D.me.dead) { D.me.hp = D.ST.hp; D.me.mp = 999; } } }, secs);
  const shot = async n => { if (SHOTS) await page.screenshot({ path: `${SHOTS}/${TAG}-${n}.png` }); };
  // a stand-in boss with the contract (unless the real one is in the build: then its begin is watched)
  await M(() => { window.__BOSS_CALLS = []; if (window.__REAL_BOSS_PROBE) { const B = PISCES_BOSS, b0 = B.begin; window.__REAL_BOSS = 1; B.begin = function (X, H, self, A) { window.__BOSS_CALLS.push({ x: A.x, y: A.y, r: A.r }); return b0.apply(this, arguments); }; return; }
    window.PISCES_BOSS = { begin(X, H, self, A) { window.__BOSS_CALLS.push({ x: A.x, y: A.y, r: A.r, inside: !!A.inside }); this.on = true; }, update() {}, drawGround() {}, drawOver() {}, cam() { return null; }, goal() { return 'Leviathan (stand-in)'; }, hideHud() { return false; }, onBossDeath() { return false; }, active() { return !!this.on; }, stop() { this.on = false; }, warm() {} }; });
  if (GL) await M(() => { const N = window.NIDHOGG_MOVES; return N && N.FGFX && N.FGFX.usable(); }).then(v => console.log('FGFX usable', v));

  await start(); await page.waitForFunction(() => { const m = window.PISCES_GATE.live; return m && m.S.round === 1 && m.S.leaps.length > 0; }, null, { timeout: 30000 }).catch(() => {});
  let r = await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, S = m.S, g = m.geo, Mm = D.M; let dais = 0, ring = 0, ringBad = 0, prop = 0;
    for (let y = 0; y < Mm.MH; y++) for (let x = 0; x < Mm.MW; x++) { const t = D.M.G[(y) * D.M.MW + (x)], d = Math.hypot(x + 0.5 - g.BA.x, y + 0.5 - g.BA.y); if (d < g.BR && t !== Mm.G[0]) dais++; if (d > g.BR + 0.6 && d < g.BR + 3.2 && y < g.BRIDGE_Y[0]) { ring++; if (t !== Mm.G[0]) ringBad++; } }
    for (const [i] of (Mm.props || new Map())) { const px = i % Mm.MW + 0.5, py = Math.floor(i / Mm.MW) + 0.5; if (Math.hypot(px - g.BA.x, py - g.BA.y) < g.BR + 4) prop++; }
    return { phase: S.phase, round: S.round, leaps: S.leaps.length, biome: D.F.biome, dais, ring, ringBad, prop, gap: Mm.G[0], goal: m.goal() }; });
  ok(r.phase === 'fish' && r.round === 1 && r.leaps >= 1 && r.biome === 'innertide', 'round 1: star-fish leap on the moon castle\'s shore ' + JSON.stringify(r));
  ok(r.dais > 300 && r.ringBad === 0 && r.prop === 0, 'the dais: a broad round platform (r 10.5) with open void round it and nothing standing near its rim ' + JSON.stringify({ dais: r.dais, ring: r.ring, ringBad: r.ringBad, prop: r.prop }));
  await shot('trial-r1');
  if (!ONLY) {
  // a star that lands on empty marble is lost
  r = await M(async () => { const D = window.__pp.arc.game._dbg, S = D.RIFT.self.mod.S, raf = () => new Promise(r => requestAnimationFrame(r)); let l = null; const t0 = performance.now(); while (performance.now() - t0 < 8000 && !l) { await raf(); l = S.leaps.find(q => q.kind === 'star'); }
    const m0 = S.misses, c0 = S.caught[0]; while (S.leaps.includes(l)) { await raf(); const a = Math.atan2(l.y - 44.5, l.x - 20.5) + Math.PI; D.me.x = 20.5 + Math.cos(a) * 7.4; D.me.y = 44.5 + Math.sin(a) * 7.4; D.me.vx = D.me.vy = 0; } return { missed: S.misses > m0, caught: S.caught[0] - c0 }; });
  ok(r.missed && r.caught === 0, 'a star that lands on empty marble is lost ' + JSON.stringify(r));
  // an eclipse eel landing on the pet hurts it
  r = await M(async () => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, S = m.S, raf = () => new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const g0 = window.__pp.st.dun.god; window.__pp.st.dun.god = false; const hp0 = D.g.dmgTaken, e0 = S.eelHits;
    const l = { kind: 'eel', x: D.me.x, y: D.me.y, sx: 20.5, sy: 44.5, t: 0, life: 0.5, sd: 1 }; S.leaps.push(l); while (S.leaps.includes(l)) { await raf(); D.me.x = l.x; D.me.y = l.y; D.me.vx = D.me.vy = 0; D.me.dodge = null; D.me.inv = 0; } await raf(); const out = { eel: S.eelHits - e0, lost: Math.round(D.g.dmgTaken - hp0), hp: Math.round(D.ST.hp) }; window.__pp.st.dun.god = g0; D.me.hp = D.ST.hp; return out; });
  ok(r.eel === 1 && r.lost > 0, 'an eclipse eel landing on the pet hurts it ' + JSON.stringify(r));
  // play the trial: stand in each silver ripple as it lands (round 1, the shadow, round 2 with frost)
  const catchStars = (round) => M(async round => { const D = window.__pp.arc.game._dbg, S = D.RIFT.self.mod.S, raf = () => new Promise(r => requestAnimationFrame(r)); const t0 = performance.now(); let maxC = 0, lives = [], wedges = 0, inter = false;
    while (performance.now() - t0 < 120000 && (S.round <= round) && S.phase === 'fish') { await raf(); D.me.hp = D.ST.hp; if (S.st === 'inter') inter = true; const st = S.leaps.filter(q => q.kind === 'star').sort((a, b) => (b.t / b.life) - (a.t / a.life)); maxC = Math.max(maxC, S.leaps.length); wedges = Math.max(wedges, S.wedgeN);
      if (st[0]) { D.me.x = st[0].x; D.me.y = st[0].y; D.me.vx = D.me.vy = 0; lives.push(st[0].life); } if (S.round > round) break; }
    return { caught: S.caught, round: S.round, st: S.st, phase: S.phase, maxC, wedges, inter, lifeMax: Math.max(...lives).toFixed(2), lifeMin: Math.min(...lives).toFixed(2), t: +(S.t).toFixed(1), misses: S.misses }; }, round);
  const t0 = await M(() => window.__pp.arc.game._dbg.RIFT.self.mod.S.t);
  r = await catchStars(1); ok(r.caught[0] === 6 && r.round === 2 && r.maxC <= 3 && r.inter, 'six stars light the first fish; the shadow passes; round 2 begins ' + JSON.stringify(r));
  await run(3.2);
  // a frost wedge: standing in it as it erupts hurts; standing out of it does not
  r = await M(async () => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, S = m.S, raf = () => new Promise(r => requestAnimationFrame(r)); const g0 = window.__pp.st.dun.god; window.__pp.st.dun.god = false; S.wedges.length = 0; S.wedgeT = 99;
    const a = Math.atan2(D.me.y - 44.5, D.me.x - 20.5), w = { a, ha: m.CFG.wedgeHA, stg: 0, hit: false, sd: 1 }; S.wedges.push(w); const f0 = S.frostHits; D.me.hp = D.ST.hp; const hp0 = D.g.dmgTaken;
    while (w.stg < 1.05) { await raf(); D.me.x = 20.5 + Math.cos(a) * 7.4; D.me.y = 44.5 + Math.sin(a) * 7.4; D.me.vx = D.me.vy = 0; D.me.dodge = null; D.me.inv = 0; } const inHit = S.frostHits - f0, lost = Math.round(D.g.dmgTaken - hp0); D.me.hp = D.ST.hp;
    const b = a + Math.PI, w2 = { a: b + 1.4, ha: m.CFG.wedgeHA, stg: 0, hit: false, sd: 2 }; S.wedges.push(w2); const f1 = S.frostHits; while (w2.stg < 1.05) { await raf(); D.me.x = 20.5 + Math.cos(b) * 7.4; D.me.y = 44.5 + Math.sin(b) * 7.4; D.me.vx = D.me.vy = 0; }
    window.__pp.st.dun.god = g0; S.wedgeT = 3; return { inHit, lost, outHit: S.frostHits - f1 }; });
  ok(r.inHit === 1 && r.lost > 0 && r.outHit === 0, 'a frost wedge erupting under the pet hurts it; out of it, nothing ' + JSON.stringify(r));
  // fairness: no star is set to land inside a wedge that is still riming over
  r = await M(async () => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, S = m.S, raf = () => new Promise(r => requestAnimationFrame(r)); let bad = 0, n = 0; const t0 = performance.now();
    while (performance.now() - t0 < 9000 && S.round === 2) { await raf(); D.me.hp = D.ST.hp; for (const l of S.leaps) { if (l.kind === 'eel' || l.t > 0.05) continue; n++; for (const w of S.wedges) { if (w.stg > 0.9) continue; const d = Math.hypot(l.x - 20.5, l.y - 44.5), da = Math.abs(Math.atan2(Math.sin(Math.atan2(l.y - 44.5, l.x - 20.5) - w.a), Math.cos(Math.atan2(l.y - 44.5, l.x - 20.5) - w.a))); if (da < w.ha && d > 4 && d < 11) bad++; } } }
    return { bad, n, wedges: S.wedgeN }; });
  ok(r.bad === 0 && r.wedges >= 1, 'no new star is set to land in a riming wedge ' + JSON.stringify(r));
  await shot('trial-r2');
  r = await catchStars(2); ok(r.caught[1] === 6 && r.round === 3 && r.wedges >= 2 && +r.lifeMin < +r.lifeMax, 'six more light the second fish (frost wedges came, the leaps quickened); round 3: the knot ' + JSON.stringify(r));
  // the golden knot: miss once (it starts again), then three in a row
  r = await M(async () => { const D = window.__pp.arc.game._dbg, S = D.RIFT.self.mod.S, raf = () => new Promise(r => requestAnimationFrame(r)); const t0 = performance.now(); let reset = false;
    while (performance.now() - t0 < 40000 && !S.won) { await raf(); D.me.hp = D.ST.hp; const l = S.leaps.find(q => q.kind === 'knot'); if (!l) continue;
      if (S.knot === 1 && !reset) { D.me.x = l.x + 4; D.me.y = l.y; if (l.t >= l.life - 0.03) reset = true; } else { D.me.x = l.x; D.me.y = l.y; } D.me.vx = D.me.vy = 0; await raf(); if (reset && S.knot === 0) reset = 'confirmed'; }
    return { won: S.won, knot: S.knot, reset, t: +S.t.toFixed(1), misses: S.misses, log: S.log }; });
  ok(r.won && r.knot === 3 && r.reset === 'confirmed', 'a missed knot-fish starts the knot again; three in a row: Pisces wakes ' + JSON.stringify(r));
  console.log('  trial time (scripted, near-perfect play, from round 1):', (r.t - t0).toFixed(1), 's');
  await run(1.0); await shot('trial-won');
  // the moon gate opens; the checkpoint is set
  await page.waitForFunction(() => window.__pp.arc.game._dbg.RIFT.self.mod.G.phase === 'open', null, { timeout: 15000 }).catch(() => {});
  r = await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, g = m.geo; return { phase: m.G.phase, sphase: m.S.phase, door: g.DOOR.map(([x, y]) => D.M.G[(y) * D.M.MW + (x)]), floor: D.M.G[Math.round(52) * D.M.MW + 20], ck: !!(window.__pp.riftState().gck || {}).moon, goal: m.goal() }; });
  ok(r.phase === 'open' && r.door.every(t => t === r.floor) && r.ck, 'the moon gate is open and the checkpoint set ' + JSON.stringify(r));
  await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 20.5; D.me.y = 27.5; }); await run(0.8); await shot('arena-bridge');
  // step onto the dais: the gate closes, the bridge falls away, the boss begins with the dais
  await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 20.5; D.me.y = 19; D.me.vx = D.me.vy = 0; }); await run(2.0);
  r = await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod, g = m.geo; return { phase: m.G.phase, sphase: m.S.phase, calls: window.__REAL_BOSS ? [] : window.__BOSS_CALLS, bossA: m.G.bossA, bossN: m.G.bossN, door: g.DOOR.map(([x, y]) => D.M.G[(y) * D.M.MW + (x)]), bridge: D.M.G[(26) * D.M.MW + (20)], gap: D.M.G[0], real: !!window.__REAL_BOSS, goal: m.goal(), song: (() => { try { return window.__pp.music && window.__pp.music.cur; } catch (e) { return null; } })() }; });
  ok(r.phase === 'boss' && r.sphase === 'boss' && r.bossN === 1 && r.bossA && Math.abs(r.bossA.x - 20.5) < 1e-6 && Math.abs(r.bossA.y - 14.5) < 1e-6 && r.bossA.r === 10.5 && r.bridge === r.gap, 'on the dais: the gate seals, the bridge falls, PISCES_BOSS.begin gets the dais { x 20.5, y 14.5, r 10.5 }; the phase is boss (The Summoning) ' + JSON.stringify(r));
  await run(1.0); await shot('arena-boss');
  // the checkpoint: the gate played again starts at the open moon gate
  await start(); await run(1.2);
  r = await M(() => { const D = window.__pp.arc.game._dbg, m = D.RIFT.self.mod; return { phase: m.G.phase, fromCk: m.G.fromCk, won: m.S.won, x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1), door: m.geo.DOOR.map(([x, y]) => D.M.G[(y) * D.M.MW + (x)]) }; });
  ok(r.phase === 'open' && r.fromCk && r.won && Math.abs(r.y - 31.6) < 1.5, 'a loss in the boss restarts at the open moon gate (checkpoint) ' + JSON.stringify(r));
  await M(() => window.PISCES_GATE.live.toArena()); await run(2.0);
  r = await M(() => ({ calls: window.PISCES_GATE.live.G.bossN, phase: window.PISCES_GATE.live.G.phase })); ok(r.calls === 1 && r.phase === 'boss', 'from the checkpoint the boss begins again ' + JSON.stringify(r));
  // no boss (window.__PIS_NOBOSS = 1): the trial's win wins the stage
  await M(() => { delete window.__pp.riftState().gck.moon; window.__PIS_NOBOSS = 1; }); await start(); await run(1.0);
  await M(() => window.PISCES_GATE.live.win());
  await page.waitForFunction(() => window.__pp.arc.state === 'end', null, { timeout: 20000 }).catch(() => {});
  ok(await M(() => window.__pp.arc.state) === 'end', 'with no boss the trial\'s win wins the gate');
  await M(() => { window.__PIS_NOBOSS = 0; });
  }
  // the pictures: GPU pieces in use (GL) or the 2D fallback (no GL), and the frame time on the phone viewport
  await start(); await run(5);
  r = await M(async () => { const D = window.__pp.arc.game._dbg, P = window.PISCES_GL, raf = () => new Promise(r => requestAnimationFrame(r)); const ts = []; let last = performance.now(); for (let i = 0; i < 150; i++) { await raf(); D.me.hp = D.ST.hp; const n = performance.now(); ts.push(n - last); last = n; } ts.sort((a, b) => a - b);
    return { gl: !!(P && P.glBase()), fx: !!(P && P.fxOn()), tiles: P ? P.STATS.tiles : 0, sprites: P ? P.STATS.sprites : 0, fails: P ? P.STATS.fails : 0, avg: +(ts.reduce((a, b) => a + b, 0) / ts.length).toFixed(1), p90: +ts[Math.floor(ts.length * 0.9)].toFixed(1) }; });
  console.log('  frame (390x844):', JSON.stringify(r));
  if (GL) ok(r.gl && r.fx && r.tiles > 0 && r.fails === 0, 'GPU: the kerb baked into tiles, the painter on ' + JSON.stringify(r)); else ok(!r.gl && r.tiles === 0, '2D fallback: no GPU pieces on a software rasteriser ' + JSON.stringify(r));
  if (GL) { await M(() => { const m = window.PISCES_GATE.live, S = m.S; m.solveRound(); }); await run(4); await M(() => { const m = window.PISCES_GATE.live; m.wedge(); m.wedge(); }); await run(1.0); await shot('trial-frost'); await run(0.6); await shot('trial-ice');
    await M(() => window.PISCES_GATE.live.win()); await run(5); await M(() => window.PISCES_GATE.live.toArena()); await M(() => { const D = window.__pp.arc.game._dbg; D.me.y = 27; }); await run(1.5); await shot('arena-open');
    r = await M(() => ({ tiles: window.PISCES_GL.STATS.tiles, key: window.PISCES_GL.STATS.key, sprites: window.PISCES_GL.STATS.sprites, fails: window.PISCES_GL.STATS.fails })); ok(r.tiles > 9 && r.fails === 0, 'GPU: the dais baked into tiles ' + JSON.stringify(r)); }
  ok(!errors.length, 'no page errors ' + errors.slice(0, 3).join(' | '));
  console.log(fails ? `${fails} FAILED` : 'ALL OK'); await browser.close(); process.exit(fails ? 1 : 0);
})();
