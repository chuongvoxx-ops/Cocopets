// (R13 CT) Rift 13 · the fourth boss: Cthulhu, the room you arrived in. All three doors cleared: the hall's launch ring, the jump, the
// arrival on the underside of the dais (the camera's roll), the seal; then every attack's warning and impact, each damage share, the
// route check, every threshold (no blow skips one), DOOM (broken at 50%; completed: the party wiped), the Three Voices (invulnerable,
// stagger exactly 6 s), Phase VI's 300 thralls (249 vs 250 souls, the single 30-bar counter), the false victory once, End of Time
// (victory vs timeout), the ending (recorded once, skipped), the end panel, a fresh encounter on every retry. Screenshots in OUT.
// HTML=/tmp/cthu.html OUT=/tmp/cthu node tests/_r13-cthulhu.js   (2D pictures: window.__R13_GL = 0)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/cthu'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Cthulhu/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(() => { window.__R13_GL = 0; window.__R13_CTHU_GL = 0; window.__R13_NOBUDGET = 1; });
  if (process.env.RM) await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; P.riftState().prog.rlyeh = 0; });
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); console.log('snap', n); };
  const waitReady = async () => { for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i); await waitReady(); };
  // game seconds (the pet's health topped up unless o.hurt; o.hold: the pet held at a place)
  const run = (secs, hold, keepHp) => M(async ([s, hold, keepHp]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { if (!keepHp) D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null, !!keepHp]);
  const CT = () => M(() => window.R13_CTHU.test.state());
  const T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f].apply(t, a || []); }, [f, a]);
  const dbg = f => M(f);
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; if (!v) console.log('FAIL', k, JSON.stringify(info || null)); else console.log('pass', k); };

  // (RM=1: reduced motion: the jump and the arrival only, the camera never rolls, a soft cut)
  if (process.env.RM) { await stage(0); await run(6.0); const d0 = await dbg(() => window.__pp.arc.game._dbg.M.marks.D[0]); await run(0.3, [d0.x, d0.y]); await snap('rm-jump');
    await waitReady(); const rolls = await M(async () => { const out = []; for (let i = 0; i < 90; i++) { await new Promise(r => requestAnimationFrame(r)); const D = window.__pp.arc.game._dbg; out.push(+D.g.roll.a.toFixed(3)); } return out; }); await snap('rm-landed');
    const st2 = await dbg(() => { const D = window.__pp.arc.game._dbg; return { z: D.me.z || 0, goal: D.RIFT.goal() }; });
    ok('reduced motion: the camera never rolls on arrival', rolls.every(r => r === 0) && st2.z === 0, { max: Math.max(...rolls.map(Math.abs)), st2 });
    console.log('errors', errors.length, errors.slice(0, 4)); await b.close(); process.exit(errors.length || Object.values(res.checks).some(v => v !== 'PASS') ? 1 : 0); }
  /* ---------- the hall after three clears: the launch ring, the jump ---------- */
  await stage(0); await run(1.0);
  res.hall = await dbg(() => { const D = window.__pp.arc.game._dbg; return { goal: D.RIFT.goal(), die: D.M.marks.D[0] }; });
  ok('hall: the launch ring is the way on', /launch ring/.test(res.hall.goal), res.hall);
  const die = res.hall.die; await run(5.0, [die.x, die.y + 3.2]); await snap('c00-hall-ring');
  await run(0.4, [die.x, die.y]); await run(0.5); await snap('c01-jump'); res.jumpZ = await dbg(() => window.__pp.arc.game && window.__pp.arc.game._dbg.me.z);
  await page.waitForTimeout(800); await snap('c02-veil');
  // the hub leads straight into the arena (stage 4)
  await waitReady();
  res.arrive0 = await dbg(() => { const D = window.__pp.arc.game._dbg; return { stage: window.__pp.arc.api.def.rift.stage, roll: +D.g.roll.a.toFixed(2), z: +(D.me.z || 0).toFixed(2), T0: !!window.R13_CTHU.test.T0 }; });
  ok('arena: stage 4 after the jump, seen upside down at first', res.arrive0.stage === 4 && res.arrive0.roll > 2.5, res.arrive0);
  await run(0.25); await snap('c03-arrive-upside'); await run(0.6); await snap('c04-arrive-turning');
  res.arrive1 = await dbg(() => ({ roll: +window.__pp.arc.game._dbg.g.roll.a.toFixed(2) }));
  await run(1.8); await snap('c05-landed');
  res.arrive2 = await dbg(() => { const D = window.__pp.arc.game._dbg; return { roll: D.g.roll.a, z: D.me.z || 0, goal: D.RIFT.goal() }; });
  ok('arena: landed right side up, then the seal to start', Math.abs(res.arrive2.roll) < 1e-3 && res.arrive2.z === 0 && /seal/.test(res.arrive2.goal), res.arrive2);
  ok('arena: no fight before the player starts it', (await CT()) === null);
  /* ---------- the seal: the fight begins ---------- */
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  await run(1.5, [C.x, C.y]); res.begin = await CT(); ok('seal: the encounter begins', res.begin && res.begin.mode === 'intro', res.begin);
  await run(2.2, [C.x, C.y + 4]); await snap('c06-waking'); await T('skipIntro'); await run(0.4, [C.x, C.y + 4]);
  await T('noAI', [true]); await snap('c07-phase1');
  /* ---------- every attack alone: its warning, then its impact (the pet held where it is hit) ---------- */
  const hold = [C.x + 1, C.y + 3];
  for (const k of ['claw', 'judg', 'tide', 'call', 'cross', 'mosaic']) { await M(k => window.R13_CTHU.test.act(k), k); await run(k === 'judg' ? 1.2 : k === 'tide' ? 1.0 : 0.9, hold); await snap(`c1-${k}-tell`); await run(k === 'judg' ? 3.4 : k === 'tide' ? 3.6 : k === 'call' ? 2.4 : k === 'mosaic' ? 5.2 : 2.6, hold); await run(0.4, hold); }
  // the safe answer to each: standing in a gap / the corridor / moving takes no blow (the route check finds one for every combination)
  res.routes = {}; for (const ks of [['claw'], ['tide'], ['call'], ['cross'], ['mosaic'], ['claw', 'tide'], ['call', 'cross'], ['mosaic', 'claw'], ['tide', 'mosaic'], ['cross', 'mosaic', 'claw'], ['call', 'tide', 'judg']]) res.routes[ks.join('+')] = await M(ks => window.R13_CTHU.test.route(ks, 30), ks);
  ok('route: single mechanics always have a safe route', ['claw', 'tide', 'call', 'cross', 'mosaic'].every(k => res.routes[k] === 30), res.routes);
  /* ---------- the thresholds: a huge blow never skips one ---------- */
  await T('noAI', [false]);
  await T('hitBars', [100]); await run(0.3, hold); res.p2 = await CT(); ok('P1 -> P2 exactly at 240', res.p2.phase === 2 && res.p2.bars === 240, res.p2);
  await run(4.5, hold); await snap('c2-phase2');
  await T('hitBars', [100]); await run(0.3, hold); res.p3 = await CT(); ok('P2 -> P3 DOOM exactly at 180, 40 s', res.p3.phase === 3 && res.p3.bars === 180 && res.p3.doom && res.p3.doom.left > 39.5, res.p3);
  await run(1.5, hold); await snap('c3-doom');
  res.doomStun = await M(async () => { const S = window.R13_CTHU.test.S; S.m.stun = 5; S.m.freeze = 5; const l0 = S.doom.left; await new Promise(r => setTimeout(r, 600)); return { l0, l1: S.doom.left, stun: S.m.stun }; });
  ok('DOOM: stun and freeze do not hold it', res.doomStun.l1 < res.doomStun.l0 && res.doomStun.stun === 0, res.doomStun);
  await T('hitBars', [100]); await run(0.3, hold); res.p4 = await CT(); ok('DOOM broken at exactly 150 -> P4', res.p4.phase === 4 && res.p4.bars === 150 && res.p4.doom.cut && !res.p4.doom.fired, res.p4);
  await T('hitBars', [60]); await run(0.2, hold); res.p4inv = await CT(); ok('P4: invulnerable at 150', res.p4inv.bars === 150 && res.p4inv.lock, res.p4inv);
  await run(3.5, hold); await snap('c4-voices'); res.p4acts = await CT();
  await T('voicesDead'); await run(0.3, hold); res.stag0 = await CT(); await snap('c4-stagger');
  await T('hitBars', [100]); await run(0.2, hold); res.stagHit = await CT(); ok('stagger: open to blows down to 120 only', res.stagHit.bars === 120, res.stagHit);
  await run(6.5, hold); res.p5 = await CT(); ok('stagger exactly 6 s, then P5 form 2', res.p5.phase === 5 && res.p5.form === 2 && res.p5.stat.stagDur >= 6 && res.p5.stat.stagDur < 6.3, { phase: res.p5.phase, form: res.p5.form, dur: res.p5.stat.stagDur });
  await run(3.0, hold); await snap('c5-unbound'); await run(2.5, hold); await snap('c5-unbound-b');
  /* ---------- Phase VI: 300 thralls, 250 souls, the counter-slash ---------- */
  await T('hitBars', [100]); await run(0.3, hold); res.p6 = await CT(); ok('P5 -> P6 exactly at 90', res.p6.phase === 6 && res.p6.bars === 90, res.p6);
  await run(3.0, hold); res.dw = await CT(); res.thralls = await M(() => window.__pp.arc.game._dbg.mons.filter(m => m.r13min && !m.dead).length);
  ok('Drowned World: exactly 300 thralls, the cast running 30 s', res.dw.dw.made === 300 && res.thralls === 300 && res.dw.dw.on, { dw: res.dw.dw, alive: res.thralls });
  res.frame300 = await M(async () => { const ts = []; let p = performance.now(); for (let i = 0; i < 40; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - p); p = n; } ts.sort((a, b) => a - b); return { median: +ts[20].toFixed(1), p90: +ts[36].toFixed(1) }; });
  await snap('c6-thralls'); await T('hitBars', [40]); await run(0.2, hold); ok('Drowned World: he is held at 90', (await CT()).bars === 90);
  await T('killThralls', [249]); await run(0.5, hold); res.s249 = await CT(); await snap('c6-souls-249'); ok('249 souls: no Excalibur yet', res.s249.dw.souls === 249 && !res.s249.exc, res.s249.dw);
  await T('killThralls', [1]); await run(0.3, hold); res.s250 = await CT(); ok('250 souls: Excalibur wakes, the rest disperse (50)', res.s250.exc && res.s250.stat.dispersed === 50 && res.s250.stat.souls === 250, { exc: res.s250.exc, st: res.s250.stat.dispersed });
  await run(1.2); await snap('c6-excalibur-drawn'); await run(0.8); await snap('c6-excalibur-clash'); await run(1.1); await snap('c6-excalibur-slash'); await run(1.2); res.counter = await CT();
  ok('counter-slash: exactly 30 bars, 90 -> 60, then stunned', res.counter.stat.counter && res.counter.stat.counter.before === 90 && res.counter.stat.counter.after === 60 && res.counter.bars === 60 && res.counter.exc.done && res.counter.exc.stun > 0, { c: res.counter.stat.counter, bars: res.counter.bars, exc: res.counter.exc });
  await T('hitBars', [100]); await run(0.3, hold); res.p7 = await CT(); ok('P6 -> P7 exactly at 30', res.p7.phase === 7 && res.p7.bars === 30, res.p7);
  await run(2.0, hold); await snap('c7-catastrophe'); await run(2.0, hold); await snap('c7-catastrophe-b');
  await T('hitBars', [100]); await run(0.3, hold); res.p8 = await CT(); ok('held at 3: the false victory', res.p8.phase === 8 && res.p8.bars === 3 && res.p8.fv && !res.p8.fv.done, res.p8);
  await run(1.5, hold); await snap('c8-false-fall'); await run(4.6, hold); res.fv = await CT(); await snap('c8-end-beyond');
  ok('false victory: exactly 90 bars, form 3, once', res.fv.fv.done && res.fv.bars === 90 && res.fv.form === 3 && res.fv.stat.fvCount === 1, { bars: res.fv.bars, form: res.fv.form, n: res.fv.stat.fvCount });
  await run(3, hold); await snap('c8-form3');
  await T('hitBars', [200]); await run(0.3, hold); res.p9 = await CT(); ok('P8 -> P9 End of Time exactly at 15, 13 s', res.p9.phase === 9 && res.p9.bars === 15 && res.p9.eot && res.p9.eot.left > 12.3 && res.p9.stat.fvCount === 1, res.p9);
  res.eotBanner = await dbg(() => window.__pp.arc.game._dbg.banners.map(b => b.s)); ok('the exact warning END OF TIME — 13 SECONDS', res.eotBanner.includes('END OF TIME \u2014 13 SECONDS'), res.eotBanner);
  await run(1.0, hold); await snap('c9-end-of-time');
  /* ---------- the kill in time: the ending, recorded once, skipped ---------- */
  const before = await M(() => ({ crystals: window.__pp.st.crystals, sealed: !!window.__pp.riftState().seals.rlyeh }));
  await T('hitBars', [20]); await run(0.5); res.dead = await CT(); ok('his death in time cancels the cast', res.dead && (res.dead.mode === 'dead') && res.dead.stat.eotLeft > 0, res.dead && { mode: res.dead.mode, eotLeft: res.dead.stat.eotLeft });
  res.rec = await M(() => { const R = window.__pp.riftState(); return { sealed: R.seals.rlyeh, gaia: R.gaia, run: R.r13, crystals: window.__pp.st.crystals }; });
  ok('recorded at his death (before the scene): the seal and the campaign', res.rec.sealed === 1 && res.rec.gaia === 1 && res.rec.crystals === before.crystals + 300 && res.rec.run.die === 0, { rec: { sealed: res.rec.sealed, gaia: res.rec.gaia, c: res.rec.crystals, c0: before.crystals, run: res.rec.run } });
  await run(1.5); await snap('c10-dying'); await run(3.6); await snap('c10-scene-a'); await run(1.8); await snap('c10-scene-b'); await run(2.4); await snap('c10-scene-c'); await run(1.9); await snap('c10-scene-die');
  await M(() => window.R13_CTHU.test.skip()); await page.waitForTimeout(1800); await snap('c11-end-panel');
  res.panel = await M(() => { const p = document.querySelector('.dun-end'); return p ? p.innerText.replace(/\s+/g, ' ') : null; });
  res.afterPanel = await M(() => ({ crystals: window.__pp.st.crystals, sealed: window.__pp.riftState().seals.rlyeh, gaia: window.__pp.riftState().gaia, prog: window.__pp.riftState().prog.rlyeh }));
  ok('end panel: sealed once, its lines shown, nothing given twice', /sealed/i.test(res.panel || '') && /Campaign complete/.test(res.panel || '') && res.afterPanel.crystals === res.rec.crystals && !/already sealed/.test(res.panel || ''), { panel: res.panel, after: res.afterPanel });
  /* ---------- a retry: everything of the encounter fresh; and the failures ---------- */
  const toPhase = async (p) => { // (from a fresh fight: through each threshold in turn)
    await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.3, hold); await T('noAI', [true]);
    if (p >= 3) { await T('hitBars', [60]); await run(0.2, hold); await T('hitBars', [60]); await run(0.2, hold); }
    if (p >= 6) { await T('hitBars', [30]); await run(0.2, hold); await T('voicesDead'); await run(0.3, hold); await run(6.3, hold); await run(2.5, hold); await T('hitBars', [60]); await run(0.3, hold); }
    if (p >= 9) { await run(3.0, hold); await T('killThralls', [250]); await run(4.6); await T('hitBars', [30]); await run(0.2, hold); await T('hitBars', [27]); await run(0.2, hold); await run(6.0, hold); await T('hitBars', [75]); await run(0.3, hold); } };
  await stage(4); await run(0.6); res.retry = await M(() => ({ T0: window.R13_CTHU.test.T0 ? { arr: !!window.R13_CTHU.test.T0.arr, began: window.R13_CTHU.test.T0.began } : null, S: !!window.R13_CTHU.test.S, roll: window.__pp.arc.game._dbg.g.roll.a }));
  ok('a retry starts at the arena (no jump), nothing carried over', res.retry.T0 && !res.retry.T0.arr && !res.retry.S && res.retry.roll === 0, res.retry);
  await toPhase(3); res.retryP3 = await CT(); ok('retry: a fresh encounter (DOOM new, no old triggers)', res.retryP3.phase === 3 && res.retryP3.doom.left > 39 && res.retryP3.stat.fvCount === 0 && res.retryP3.stat.excCount === 0, res.retryP3);
  await T('doomLeft', [0.3]); await run(1.0); res.doomWipe = await M(() => ({ over: window.__pp.arc.game._dbg.g.over, dead: window.__pp.arc.game._dbg.me.dead, down: window.__pp.arc.game._dbg.party.every(m => m.down), stat: window.R13_CTHU.test.S && window.R13_CTHU.test.S.stat.wipe }));
  ok('DOOM completes: every pet knocked out', res.doomWipe.dead && res.doomWipe.down, res.doomWipe); await snap('c12-doom-wipe');
  await page.waitForTimeout(2200);
  await stage(4); await toPhase(6); await run(2.8, hold); res.r249 = await CT(); await T('killThralls', [249]); await run(0.4, hold); await T('castLeft', [0.3]); await run(1.0); res.dwWipe = await M(() => ({ dead: window.__pp.arc.game._dbg.me.dead, down: window.__pp.arc.game._dbg.party.every(m => m.down), souls: window.R13_CTHU.test.S && window.R13_CTHU.test.S.dw ? window.R13_CTHU.test.S.dw.souls : null }));
  ok('249 souls at the end of the cast: the party wiped', res.dwWipe.dead && res.dwWipe.down && res.dwWipe.souls === 249, { at: res.r249 && res.r249.phase, w: res.dwWipe }); await snap('c13-drowned-wipe');
  await page.waitForTimeout(2200);
  await stage(4); await toPhase(9); res.r9 = await CT(); await T('eotLeft', [0.3]); await run(1.0); res.eotWipe = await M(() => ({ dead: window.__pp.arc.game._dbg.me.dead, down: window.__pp.arc.game._dbg.party.every(m => m.down) }));
  ok('End of Time at 13 s: the party wiped', res.r9 && res.r9.phase === 9 && res.eotWipe.dead && res.eotWipe.down, { r9: res.r9 && { phase: res.r9.phase, bars: res.r9.bars, eot: res.r9.eot }, w: res.eotWipe }); await snap('c14-eot-wipe');
  /* ---------- each attack's damage as a share of the pet's maximum health (a fresh attempt with the god mode off) ---------- */
  await M(() => { window.__pp.st.dun.god = false; }); await stage(4); await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.4, [C.x, C.y + 4]); await T('noAI', [true]);
  const shares = {};
  for (const k of ['claw', 'judg', 'tide', 'call', 'cross', 'mosaic']) {
    await M(() => { const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; D.me.inv = 0; });
    await M(k => window.R13_CTHU.test.act(k), k);
    await M(k => { const S = window.R13_CTHU.test.S, A = S.acts[0], D = window.__pp.arc.game._dbg, C = S.C; if (k === 'tide') { const s = A.gs + (A.gs > 0 ? -A.gw : A.gw); D.me.x = C.x + Math.cos(A.na) * s; D.me.y = C.y + Math.sin(A.na) * s; } else if (k === 'cross') { D.me.x = A.strikes[0].x; D.me.y = A.strikes[0].y; } else if (k === 'call') { D.me.x = C.x; D.me.y = C.y + 1; } }, k);
    const at = await M(() => { const D = window.__pp.arc.game._dbg; return [D.me.x, D.me.y]; });
    await run(k === 'judg' ? 4.6 : k === 'tide' ? 4.6 : k === 'call' ? 3.3 : k === 'mosaic' ? 6.1 : 3.5, at, true);
    shares[k] = await M(() => { const S = window.R13_CTHU.test.S; return Object.assign({}, S.stat.lastHit, { hits: Object.assign({}, S.stat.hits) }); });
    await M(() => { const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; }); await run(0.8, [C.x, C.y + 4]);
  }
  res.shares = shares;
  const want = { claw: 0.25, judg: 0.2, tide: 0.225, call: 0.25, cross: 0.225, mosaic: 0.2 };
  for (const k in want) ok(`damage ${k} = ${want[k] * 100}% of max HP`, shares[k] && shares[k].kind === k && Math.abs(shares[k].want / shares[k].max - want[k]) < 1e-9 && Math.abs(shares[k].lost / shares[k].max - want[k]) < 0.02, shares[k]);
  console.log(JSON.stringify({ shares: res.shares, routes: res.routes, frame300: res.frame300, combos: res.fv && res.fv.stat.combos.slice(0, 30), routeStat: res.fv && res.fv.stat.routes, p4acts: res.p4acts && res.p4acts.acts, arrive: [res.arrive0, res.arrive1, res.arrive2] }));
  const fails = Object.entries(res.checks).filter(([, v]) => v !== 'PASS'); console.log('checks', Object.keys(res.checks).length, 'fails', fails.length);
  console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length || fails.length ? 1 : 0);
})();
