// (PB) The Pisces gate's boss: Leviathan, The Glacial Sovereign (PISCES_BOSS, 20zj2). Started on any gate map: the test floors a round
// arena (radius 10.5) in the middle of the current Pisces gate's map and calls PISCES_BOSS.begin there with a made-up A (the gate file's
// own hooks are replaced by the boss's, as 20zj forwards them). Checks: every anima power and new move at its warning / live / impact /
// recovery, the pet held where it strikes: a blow lands, and only inside its lit warning; the safe answer to each (the wedge, a gap lane,
// out through the wall's opening, the far side of Exodus) takes no blow; the four orb patterns, each with a route, a bot on the route
// untouched, no pattern twice running in the fight's own rotation, every orb cleared when a phase ends; the phases by health; a wipe; a
// win (X.winStage once). GPU=1: screenshots of Leviathan and each move on the painter (window.__NG_GL = 1), frame time in the busiest
// moment on the phone viewport.   HTML=/tmp/pisboss.html OUT=/tmp/pisboss node tests/_pisces-boss.js   (GPU=1 for the pictures)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/pisboss'; fs.mkdirSync(OUT, { recursive: true }); const GPU = !!process.env.GPU, SKIP = (process.env.SKIP || '').split(',');
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (/EXO|PBDBG/.test(m.text())) console.log(m.text()); });
  page.on('console', m => { if (m.type() === 'warning' && /Leviathan/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(gpu => { window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; if (gpu) { window.__NG_GL = 1; window.__LV_GL = 1; } else { window.__NG_GL = 0; } }, GPU);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 80; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon']) P.riftState().seals[id] = 1; P.st.dun.best = 120; P.openMap(); P.dun.setMapTab('rift', true);
    const G = P.RIFT_GATES.moon, m0 = G.make; G.make = function (X, self, H) { window.__pbCap = { X, self, H }; return m0.call(this, X, self, H); }; });
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; console.log((v ? 'pass ' : 'FAIL ') + k + (v ? '' : ' ' + JSON.stringify(info || null).slice(0, 900))); };
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); console.log('snap', n); };
  const startGate = async () => { await M(() => { const P = window.__pp; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.openMap(); P.dun.setMapTab('rift', true); P.startGate('moon'); }); await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 1200000 }); await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 1200000 }); await page.waitForTimeout(400); };
  // the arena: a round floor of radius 10.5 in the map's middle; the old gate's own hooks replaced by the boss's
  const setup = () => M(() => { const D = window.__pp.arc.game._dbg, X = window.__pbCap.X, Mp = D.M, cx = Math.floor(Mp.MW / 2) + 0.5, cy = Math.floor(Mp.MH / 2) + 0.5, R = 10.5;
    for (let y = 0; y < Mp.MH; y++) for (let x = 0; x < Mp.MW; x++) { const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy); if (d < R + 0.6) X.setTile(x, y, 1); else if (d < R + 2.5) X.setTile(x, y, 0); } try { X.retile(); } catch (e) {}
    const mod = D.RIFT.self.mod, B = window.PISCES_BOSS; D.RIFT.objs.length = 0; for (const m of D.mons) if (!m.boss) m.dead = true;
    mod.update = dt => B.update(dt); mod.drawGround = () => {}; mod.drawOver = () => {}; mod.cam = () => B.cam(); mod.goal = () => B.goal(); mod.onBossDeath = m => B.onBossDeath(m); mod.hideHud = () => B.hideHud(); mod.tap = () => false;
    D.me.x = cx; D.me.y = cy + 5; D.me.vx = D.me.vy = 0;
    const H = window.__pbCap.H;
    B.begin(X, H, window.__pbCap.self, { cx, cy, r: R, inside: (x, y) => Math.hypot(x - cx, y - cy) < R - 0.3 }); return { cx, cy, R }; });
  // game seconds; hold: [x, y] the pet held there (or a function name on window.__pbHold); the pet's health topped up
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 25000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold === 'route') { const p = window.PISCES_BOSS.test.routePos(); if (p) { D.me.x = p[0]; D.me.y = p[1]; } } else if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; } D.me.vx = D.me.vy = 0; } } }, [secs, hold]);
  const T = (f, a) => M(([f, a]) => { const t = window.PISCES_BOSS.test; return t[f].apply(t, a || []); }, [f, a]);
  const ST = () => T('state');
  const hitsOf = async (kind, from) => (await T('hits')).filter((h, i) => i >= (from || 0) && (!kind || h.kind === kind || (Array.isArray(kind) && kind.includes(h.kind))));
  const nHits = async () => (await T('hits')).length;
  // to a phase by health (transitions run while the AI is held), until the fight is quiet again
  const settle = async k => { await T('hold', [true]); await T('setK', [k]); for (let i = 0; i < 24; i++) { await run(0.5, P0); const s = await ST(); if (s.mode === 'fight' && !s.tel && !s.mv && !s.act && !(s.ult && !s.ult.done) && !s.wave) break; } };

  await startGate(); const A = await setup(); console.log('arena', A);
  await run(0.4); await snap('p00-intro'); await run(2.6); await snap('p01-rising');
  const P0 = [A.cx + 1.5, A.cy + 4];
  const s0 = await ST(); ok('intro: the whale rises from its frost sigil (the anima rig, not yet fighting)', s0 && s0.mode === 'intro' && s0.a.ready === true || s0.mode === 'intro', s0);
  await T('skipIntro'); await run(0.5); await T('hold', [true]); const s1 = await ST(); ok('the fight begins in phase I', s1.mode === 'fight' && s1.phase === 1 && s1.a.st === 'fight', s1);
  await run(1.0, [A.cx + 1, A.cy + 4]); await snap('p02-phase1');

  /* ---------- every anima power and new move: warning, live, impact, recovery; the pet held where it strikes ---------- */
  const plan = {
    surge: { hold: () => P0, tell: 0.7, live: 1.4, rest: 1.4 },
    vortex: { hold: () => P0, tell: 0.8, live: 1.8, rest: 2.2 },
    prison: { hold: () => P0, tell: 0.8, live: 1.2, rest: 1.2 },
    lament: { hold: async () => { const s = await ST(); return [s.a.x + 2.5, s.a.y + 1.5]; }, tell: 1.0, live: 1.6, rest: 1.4 },
    sweep: { hold: async () => null, tell: 1.2, live: 2.0, rest: 2.4 },
    breach: { hold: () => null, tell: 1.6, live: 1.6, rest: 2.8 },
    hail: { hold: () => P0, tell: 0.9, live: 1.6, rest: 2.0 },
    wall: { hold: () => null, tell: 0.9, live: 3.5, rest: 4.8 },
    song: { hold: () => null, tell: 0.9, live: 2.5, rest: 4.4 },
    exodus: { hold: () => null, tell: 0.8, live: 3.2, rest: 4.4 },
  };
  res.moves = {};
  for (const k of ['surge', 'vortex', 'prison', 'lament', 'hail', 'sweep', 'breach', 'wall', 'song', 'exodus']) { if (SKIP.includes('moves')) break;
    if (k === 'sweep' || k === 'breach' || k === 'wall' || k === 'song') await settle(k === 'sweep' || k === 'breach' ? 0.7 : 0.45);
    if (k === 'exodus') await settle(0.2);
    await run(0.6, P0); const n0 = await nHits(); const p = plan[k]; let hold = await p.hold();
    await T('force', [k]); await run(0.05, hold || P0);
    // where it strikes: a point inside its warning (the lit target is where the pet stands; the new moves: a lit place)
    const where = await M(k => { const t = window.PISCES_BOSS.test, S = t.S, M = S.mv; if (!M) return null;
      if (k === 'sweep') { const an = M.a0 + M.dir * M.span * 0.5; return [M.ox + Math.cos(an) * 5, M.oy + Math.sin(an) * 5]; }
      if (k === 'breach') return [M.px, M.py];
      if (k === 'wall') { const an = M.th0 + Math.PI; return [S.cx + Math.cos(an) * 8.6, S.cy + Math.sin(an) * 8.6]; }
      if (k === 'song') { const an = t.MOVES.song.ph(M, 1) + Math.PI / 3 * 0.5 + 0.9; return [M.x + Math.cos(an) * 4.8, M.y + Math.sin(an) * 4.8]; }
      return null; }, k);
    if (where) hold = where;
    if (k === 'exodus') { const s = await ST(); hold = s.tel ? [s.tel.x, s.tel.y] : P0; }
    if (k === 'lament') hold = await p.hold();
    await run(p.tell, hold); await snap(`m-${k}-1warn`);
    const sw = await ST(); if (k === 'lament') hold = [sw.a.x + 2.5, sw.a.y + 1.5];
    if (k === 'wall') { // inside the ring, held against the closing wall, then at the middle for the last of it
      await run(p.live * 0.5, hold); await snap(`m-${k}-2live`); const s = await ST(); await run(p.live * 0.5, [A.cx + 0.8, A.cy]); await snap(`m-${k}-3impact`); await run(p.rest, [A.cx + 0.8, A.cy]); }
    else { await run(p.live * 0.5, hold); await snap(`m-${k}-2live`); await run(p.live * 0.5, hold); await snap(`m-${k}-3impact`); await run(p.rest, hold); }
    await snap(`m-${k}-4recover`);
    const kinds = k === 'breach' ? ['breach', 'quake'] : k === 'wall' ? ['wall', 'crush'] : [k];
    const hs = await hitsOf(kinds, n0), st = await ST();
    res.moves[k] = { hits: hs.length, unlit: hs.filter(h => !h.lit).length, after: st.mv || st.act || st.tel || (st.ult && !st.ult.done ? 'ult' : null) };
    ok(`${k}: its blow lands on the pet where it was warned (${hs.length} blows, all lit)`, hs.length > 0 && hs.every(h => h.lit), { hs: hs.slice(0, 6), st: { mv: st.mv, act: st.act, ult: st.ult } });
    ok(`${k}: it ends (recovery, nothing left running)`, !st.mv && !st.tel && !(st.act && st.act.kind === k) && !(st.ult && !st.ult.done), st);
  }
  // every blow of the whole fight so far landed inside a lit warning
  const allH = await T('hits'); ok('every blow so far landed inside its lit warning', allH.every(h => h.lit), allH.filter(h => !h.lit).slice(0, 6));

  if (!SKIP.includes('safe')) {
  /* ---------- the safe answers: no blow ---------- */
  res.safe = {};
  const safeRun = async (k, pick, secs) => { await run(0.8, P0); const n0 = await nHits(); const fr = await T('force', [k]); await run(0.05, P0); const sq = await ST(); if (!sq.mv && !sq.tel) console.log('PBDBG force', k, fr, JSON.stringify(sq).slice(0, 400)); const at = await M(pick); await run(secs, at); const hs = await hitsOf(null, n0); res.safe[k] = { at, hits: hs.map(h => h.kind) }; return hs; };
  await settle(0.45);
  let hs = await safeRun('sweep', () => { const M = window.PISCES_BOSS.test.S.mv; return [M.ox + Math.cos(M.psi) * 7, M.oy + Math.sin(M.psi) * 7]; }, 5.4); ok('sweep: standing in the gold wedge, untouched', !hs.some(h => h.kind === 'sweep'), res.safe.sweep);
  hs = await safeRun('breach', () => { const M = window.PISCES_BOSS.test.S.mv; const ga = M.gp; return [M.px + Math.cos(ga) * 6, M.py + Math.sin(ga) * 6]; }, 5.2); ok('breach: in a gold lane, the shockwave passes', !hs.some(h => h.kind === 'breach' || h.kind === 'quake'), res.safe.breach);
  // the wall: walk out through its opening (a bot following the opening outward)
  { await run(0.8, P0); const n0 = await nHits(); await T('force', ['wall']); res.wallEsc = await M(async () => { const t = window.PISCES_BOSS.test, D = window.__pp.arc.game._dbg, S = t.S, Mv = S.mv; let out = false, gt = D.g.t;
      for (let i = 0; i < 3000 && S.mv === Mv; i++) { await new Promise(r => requestAnimationFrame(r)); const gd = Math.min(0.1, D.g.t - gt); gt = D.g.t; D.me.hp = D.ST.hp; const R = t.MOVES.wall.R(Mv), op = t.MOVES.wall.open(Mv), d = Math.hypot(D.me.x - S.cx, D.me.y - S.cy);
        const want = out ? R + 1.6 : (Mv.t < 1.6 ? 3.5 : R + 1.6), tx = S.cx + Math.cos(op) * want, ty = S.cy + Math.sin(op) * want, dx = tx - D.me.x, dy = ty - D.me.y, dl = Math.hypot(dx, dy), st = Math.min(dl, 4.0 * gd);
        if (dl > 0.01) { D.me.x += dx / dl * st; D.me.y += dy / dl * st; } if (d > R + 0.9) out = true; }
      return { out, d: Math.hypot(D.me.x - S.cx, D.me.y - S.cy) }; });
    hs = await hitsOf(null, n0); ok('wall: out through the moving opening, untouched', res.wallEsc.out && !hs.some(h => h.kind === 'wall' || h.kind === 'crush'), { esc: res.wallEsc, hs }); }
  await settle(0.2);
  hs = await safeRun('exodus', () => { const S = window.PISCES_BOSS.test.S, U = S.a.lvS && S.a.lvS.ult, T0 = S.tel || (U ? { x: U.cx, y: U.cy } : { x: S.cx, y: S.cy }); const an = Math.atan2(T0.y - S.cy, T0.x - S.cx) + Math.PI; return [S.cx + Math.cos(an) * 9.3, S.cy + Math.sin(an) * 9.3]; }, 7.5); ok('exodus: on the far side, outside its light, untouched', !hs.some(h => h.kind === 'exodus'), res.safe.exodus);

  }
  /* ---------- the glacial orbs ---------- */
  res.orbs = {};
  await T('setK', [0.6]); await run(1.0, P0);
  for (const pat of ['spiral', 'fans', 'rings', 'cross']) { await run(0.6, P0); const n0 = await nHits(); const w = await T('orbs', [pat]); await run(0.3, 'route'); if (pat === 'rings') await snap('o-rings'); if (pat === 'spiral') await snap('o-spiral');
    await run(1.2, 'route'); await snap(`o-${pat}`); await run(7, 'route'); const h = await hitsOf('orb', n0); res.orbs[pat] = { w, hits: h.length }; ok(`orbs ${pat}: a route each cast, and a bot on it is untouched`, w && w.route && h.length === 0, res.orbs[pat]); }
  // held still in the open, some wave strikes (they are not harmless)
  { await run(0.5, P0); const n0 = await nHits(); await T('orbs', ['fans']); await run(6, P0); const h = await hitsOf('orb', n0); ok('orbs: standing still in a fan, the orbs strike', h.length > 0, h.length); }
  if (!SKIP.includes('rot')) {
  // the fight's own rotation: no pattern twice running, a route every cast
  await T('hold', [false]); await M(() => { window.PISCES_BOSS.test.S.orbLog.length = 0; });
  await M(async () => { const D = window.__pp.arc.game._dbg, t = window.PISCES_BOSS.test; const t0 = performance.now(); let g0 = D.g.t; while (D.g.t - g0 < 75 && performance.now() - t0 < 900000) { await new Promise(r => requestAnimationFrame(r)); D.me.hp = D.ST.hp; const p = t.routePos(); if (p) { D.me.x = p[0]; D.me.y = p[1]; } else { const s = t.safeSpot(D.me.x, D.me.y); if (s) { const dx = s.x - D.me.x, dy = s.y - D.me.y, dl = Math.hypot(dx, dy), st = Math.min(dl, 4.0 / 60); if (dl > 0.01) { D.me.x += dx / dl * st; D.me.y += dy / dl * st; } } } if (t.realK() < 0.52) t.setK(0.6); } });
  const log = await T('orbLog'); res.orbLog = log.map(l => l.pat + (l.skipped ? '(skip)' : ''));
  ok('orbs in the fight: at least three waves in 75 s, never the same pattern twice running', log.length >= 3 && log.every((l, i) => i === 0 || l.pat !== log[i - 1].pat), res.orbLog);
  ok('orbs in the fight: a route checked every cast', log.every(l => l.skipped || (l.route && l.route.Q)), log.slice(0, 3));
  res.autoHits = (await T('hits')).filter(h => h.t > 0).slice(-40).map(h => h.kind + (h.lit ? '' : '!'));
  }
  if (!SKIP.includes('phases')) {
  /* ---------- phases by health ---------- */
  await startGate(); const A2 = await setup(); await T('skipIntro'); await run(0.5); await T('hold', [true]);
  const ph = []; for (const k of [0.76, 0.74]) { await T('setK', [k]); await run(0.15, P0); ph.push((await ST()).phase); await settle(k); }
  await T('orbs', ['spiral']); await run(1.6, P0); const before = await ST(); await T('setK', [0.49]); await run(0.15, P0); const after = await ST(); ph.push(after.phase);
  ok('orbs: every orb cleared when a phase ends', before.orbs > 0 && after.orbs === 0 && !after.wave && after.phase === 3, { before: before.orbs, after: { orbs: after.orbs, wave: after.wave, phase: after.phase } });
  await settle(0.49);
  for (const k of [0.26, 0.24]) { await T('setK', [k]); await run(0.15, P0); ph.push((await ST()).phase); await settle(k); }
  res.phases = ph; ok('phases by health: 75% / 50% / 25%', JSON.stringify(ph) === JSON.stringify([1, 2, 3, 3, 4]), ph);
  await T('hold', [false]); await run(4.0, P0); const sx = await ST(); ok('phase IV: Exodus comes at once', (sx.stat.casts.exodus || 0) >= 1, sx.stat.casts);

  }
  if (!SKIP.includes('wipe')) {
  /* ---------- a wipe ---------- */
  await M(() => { window.__pp.st.dun.god = false; }); await startGate(); await setup(); await T('skipIntro'); await run(0.5);
  res.wipe = await M(async () => { const D = window.__pp.arc.game._dbg, t = window.PISCES_BOSS.test; const t0 = performance.now(); let n = 0;
    while (performance.now() - t0 < 60000 && window.__pp.arc.state === 'play') { await new Promise(r => requestAnimationFrame(r)); if (!D.me.dead) { D.me.hp = Math.min(D.me.hp, 1); D.me.inv = 0; if (!t.S.wave && t.S.mode === 'fight' && n++ % 120 === 0) t.orbs('fans'); const o = t.ORBS.find(q => q.on); if (o) { D.me.x = o.x; D.me.y = o.y; } } }
    await new Promise(r => setTimeout(r, 2500)); return { state: window.__pp.arc.state, dead: D.me.dead, orbs: t.orbLive, active: window.PISCES_BOSS.active() }; });
  ok('a wipe: the party falls, the run ends (and no orb is left flying)', (res.wipe.state === 'end' || res.wipe.dead) && !res.wipe.orbs, res.wipe);
  await M(() => { window.__pp.st.dun.god = true; });

  }
  /* ---------- the busiest moment: the Glacial Wall closing, a spiral of orbs, standing spears; frame time on the phone viewport ---------- */
  if (!SKIP.includes('perf')) { await startGate(); await setup(); await T('skipIntro'); await run(0.5); await T('hold', [true]); await settle(0.45);
    await T('force', ['wall']); await run(1.8, [A.cx + 2, A.cy + 3]); await T('orbs', ['spiral']); await M(() => { const S = window.PISCES_BOSS.test.S; for (let i = 0; i < 14; i++) S.spikes.push({ x: S.cx + Math.cos(i) * 5, y: S.cy + Math.sin(i) * 4, h: 1.3, life: 6, t: 0.5, rise: 0.1, rr: 0.2, lean: 0.1, az: i, seed: i * 31, glow: 0.5, shat: false }); });
    await run(0.8, [A.cx + 2, A.cy + 3]); await snap('perf-busiest');
    res.perf = await M(async () => { const D = window.__pp.arc.game._dbg, ts = []; let last = performance.now(); const t0 = last; while (performance.now() - t0 < 4000) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; D.me.hp = D.ST.hp; } ts.sort((a, b) => a - b); const avg = ts.reduce((a, b) => a + b, 0) / ts.length; return { frames: ts.length, avgMs: +avg.toFixed(1), p50: +ts[ts.length >> 1].toFixed(1), p90: +ts[Math.floor(ts.length * 0.9)].toFixed(1), orbs: window.PISCES_BOSS.test.orbLive, spikes: window.PISCES_BOSS.test.S.spikes.length, fg: (window.__pp.arc.game && window.NIDHOGG_MOVES && window.NIDHOGG_MOVES.FGFX && window.NIDHOGG_MOVES.FGFX.usable()) || false }; });
    console.log('perf', JSON.stringify(res.perf)); await T('hold', [false]); }

  /* ---------- a win: the defeat cinematic, X.winStage once ---------- */
  await startGate(); await setup(); await T('skipIntro'); await run(0.5);
  await M(() => { const D = window.__pp.arc.game._dbg; window.__pbWins = 0; const X = window.__pbCap.X, w0 = X.winStage; X.winStage = function () { window.__pbWins++; return w0.apply(this, arguments); }; const S = window.PISCES_BOSS.test.S; S.m.hp = 1; D.hitMon(S.m, 1e9, { flat: true }); });
  await run(1.2, P0); await snap('w-defeat-1'); await run(2.6, P0); await snap('w-defeat-2'); await run(2.0, P0); await snap('w-defeat-3');
  await run(4.5, P0); res.win = await M(() => ({ wins: window.__pbWins, won: window.__pp.arc.game && window.__pp.arc.game._dbg.g.won, active: window.PISCES_BOSS.active() }));
  ok('a win: the defeat plays, X.winStage once', res.win.wins === 1 && res.win.won && !res.win.active, res.win);

  console.log(JSON.stringify({ moves: res.moves, safe: res.safe, orbLog: res.orbLog, phases: res.phases, autoHits: res.autoHits }));
  console.log('errors', errors.length, errors.slice(0, 5));
  fs.writeFileSync(`${OUT}/result.json`, JSON.stringify(res, null, 1));
  const fails = Object.values(res.checks).filter(v => v !== 'PASS').length; console.log(fails ? `${fails} FAILED` : 'ALL PASS');
  await b.close(); process.exit(errors.length || fails ? 1 : 0);
})();
