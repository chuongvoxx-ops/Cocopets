// (R13 XO) Rift 13 · Love's guardian: Xoth, the Heart of the Drowned Star. Reaches the Heart Orchid (the 200 beaten), screenshots the
// rise, every attack's warning and blow, the crossing to the upper flower (the camera's roll) and back, each of the four phases
// (health forced), the fall, the scene and the exit, the checkpoint on a retry; checks the pool (the pearl guarded, the tentacles'
// blows forwarded, an area blow counted once), the upper flower's surface, the clear saved first, and that no page error occurs.
// HTML=/tmp/xoth.html OUT=/tmp/xoth node tests/_r13-xoth.js   (GL=1: the GPU pictures on SwiftShader, after the shader's compile)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/xoth'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844), GLON = !!process.env.GL;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Xoth/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(() => { window.__R13_GL = 0; window.__XOTH_GL = 0; window.__AZA_GL = 0; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 3, done: '' }; });
  // (SwiftShader: the GPU model is slow; the fight runs on the 2D picture and each screenshot, with GL=1, switches the GPU model on for a few frames)
  if (GLON) { const t0 = Date.now(); await M(async () => { window.__XOTH_GL = 1; const G = window.R13_XOTH_GL, cv = document.createElement('canvas'); cv.width = cv.height = 64; const c = cv.getContext('2d'); G.on(); try { G.studio(c, 32, 40, 3, {}, { fallback: false }); } catch (e) {} window.__XOTH_GL = 0; }); console.log('shader ready in', ((Date.now() - t0) / 1000).toFixed(0), 's'); }
  const snap = async n => { if (GLON) { await M(() => { window.__XOTH_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (GLON) await M(() => { window.__XOTH_GL = 0; }); console.log('snap', n, GLON ? 'gl' : '2d'); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  // game seconds (the pet's health topped up; hold: the pet held at a place)
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold && !D.me.ride) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const A = () => M(() => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; if (!S) return null; return { mode: S.mode, phase: S.phase, bars: Math.ceil(S.m.hp / S.barHP - 1e-9), flower: S.flower, flip: !!S.flip, roll: +D.g.roll.a.toFixed(3), exposed: +S.exposeT.toFixed(1), acts: S.acts.map(a => a.kind), C: S.C, comp: S.comp.state, parts: S.parts.length, gpu: window.R13_XOTH_GL.info() }; });
  const res = {};
  await stage(2); await run(0.8);
  res.start = await M(() => { const D = window.__pp.arc.game._dbg; return { mons: D.mons.filter(m => !m.dead).length + (D.g.reserve || []).length, goal: D.RIFT.goal(), name: D.F && D.F.name }; });
  // the two hundred beaten: paired flowers open; a step onto the petals wakes Xoth
  await M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons.concat(D.g.reserve || [])) { if (!m.dead && !m.boss) { m.hp = 0; m.dead = true; } } D.g.reserve.length = 0; });
  await run(0.6); res.open = await M(() => window.__pp.arc.game._dbg.RIFT.goal());
  await M(() => { const D = window.__pp.arc.game._dbg, O = D.M.marks.O[0]; D.me.x = O.x + 0.5; D.me.y = O.y + 5.2; });
  await run(0.4); res.began = await A(); if (!res.began) { console.log('NO BOSS', JSON.stringify(res)); console.log('errors', errors); await b.close(); process.exit(1); }
  const C = res.began.C, hold = [C.x + 1.0, C.y + 4.6];
  await run(1.2, hold); await snap('x01-companion'); await run(2.4, hold); await snap('x02-sealed'); await run(1.6, hold); await snap('x03-rising'); await run(2.0, hold);
  res.p1 = await A(); await M(() => window.R13_XOTH.test.noAI(true)); await run(0.5, hold); await snap('x04-phase1');
  // the pool: the pearl guarded behind its ribs; a tentacle's blow forwarded; an area blow (pearl and tentacles) counted once
  res.pool = await M(async () => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S, m = S.m, bh = S.barHP, h0 = m.hp; D.hitMon(m, bh * 4, { noCrit: true }); const guarded = (h0 - m.hp) / bh;
    const p = S.parts[0].m, h1 = m.hp; D.hitMon(p, bh * 2, { noCrit: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const fwd = (h1 - m.hp) / bh;
    window.R13_XOTH.test.expose(5); const h2 = m.hp; D.hitMon(m, bh * 2, { noCrit: true }); for (const q of S.parts) D.hitMon(q.m, bh * 2, { noCrit: true }); await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r))); const area = (h2 - m.hp) / bh; window.R13_XOTH.test.expose(0);
    window.R13_XOTH.test.setBars(299); return { guarded: +guarded.toFixed(2), fwd: +fwd.toFixed(2), area: +area.toFixed(2) }; });
  // every attack alone: its warning, then its blow
  for (const [k, tell, after] of [['beats', 0.9, 1.0], ['thread', 0.9, 0.9], ['arms', 0.9, 1.0]]) { await M(k => window.R13_XOTH.test.act(k), k); await run(tell, hold); await snap(`x1-${k}-tell`); await run(after, hold); await snap(`x1-${k}-hit`); await run(1.4, hold); }
  res.armsOpen = await A(); await snap('x1-pearl-open');
  // Phase II: across the canopy (the thread draws tight, the pet launched, the camera rolled on landing)
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(226); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(0.25);
  res.p2a = await A(); await run(0.75); await snap('x2-launch'); res.p2fly = await A(); await run(0.9); await snap('x2-rolling'); res.p2roll = await A(); await run(1.6);
  res.p2 = await A(); res.surf = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; return { disc: D.RIFT.surfAt(S.C.x + 2, S.C.y), pet: D.RIFT.petSurf ? D.RIFT.petSurf() : null, off: D.RIFT.surfAt(S.C.x + 12, S.C.y + 12) }; });
  await snap('x2-upper');
  for (const [k, tell, after] of [['longing', 1.2, 0.9], ['parting', 1.2, 0.8], ['thread', 0.9, 0.9]]) { await M(k => window.R13_XOTH.test.act(k), k); await run(tell, hold); await snap(`x2-${k}-tell`); await run(after, hold); await snap(`x2-${k}-hit`); await run(1.6, hold); }
  // Phase III: back down, the echoes, the embrace
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(151); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(3.6);
  res.p3 = await A();
  for (const [k, tell, after] of [['thread+echo', 1.0, 1.3], ['longing+beats', 1.1, 1.2], ['embrace', 1.2, 1.0]]) { await M(k => window.R13_XOTH.test.act(k), k); await run(tell, hold); await snap(`x3-${k.replace('+', '-')}-tell`); await run(after, hold); await snap(`x3-${k.replace('+', '-')}-hit`); await run(1.6, hold); }
  // the embrace escaped through the gap (the pet walked out toward the pearl): free, the pearl exposed
  res.embraceFree = await M(async () => { const S = window.R13_XOTH.S, D = window.__pp.arc.game._dbg; window.R13_XOTH.test.act('embrace'); const A2 = S.acts.find(a => a.kind === 'embrace'); const t0 = performance.now(); while (A2 && A2.t < A2.tell * 0.6 && performance.now() - t0 < 20000) await new Promise(r => requestAnimationFrame(r));
    if (A2) { D.me.x = A2.E.x + Math.cos(A2.gA) * (A2.r + 0.6); D.me.y = A2.E.y + Math.sin(A2.gA) * (A2.r + 0.6); } const f0 = S.stat.freed; const t1 = performance.now(); while (S.acts.length && performance.now() - t1 < 20000) { await new Promise(r => requestAnimationFrame(r)); if (A2) { D.me.x = A2.E.x + Math.cos(A2.gA) * (A2.r + 0.6); D.me.y = A2.E.y + Math.sin(A2.gA) * (A2.r + 0.6); } } return { freed: S.stat.freed - f0, sealed: S.stat.sealed, exposed: +S.exposeT.toFixed(1) }; });
  // Phase IV: let go
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(61); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(2.0, hold);
  res.p4 = await A();
  for (const [k, tell, after] of [['wave', 0.9, 0.8], ['echo', 1.4, 0.8]]) { await M(k => window.R13_XOTH.test.act(k), k); await run(tell, hold); await snap(`x4-${k}-tell`); await run(after, hold); await snap(`x4-${k}-hit`); await run(1.6, hold); }
  await M(() => window.R13_XOTH.test.noAI(false)); await run(4, hold); await snap('x4-letgo'); res.p4b = await A();
  // the fall: the clear saved first; the scene; the way out
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(1); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(0.3);
  res.fallen = await M(() => ({ done: window.__pp.riftState().r13.done, lk: window.__pp.riftState().r13.lk || null, S: window.R13_XOTH.S && window.R13_XOTH.S.mode }));
  await run(1.6); await snap('x5-falling'); await run(2.0); await snap('x5-freed'); await run(1.6); await snap('x5-noses'); await run(1.6); await snap('x5-fireflies'); await run(1.6); await snap('x5-entrance');
  await run(4.0); res.end = await M(() => { const D = window.__pp.arc.game._dbg; return { S: !!window.R13_XOTH.S, done: D.RIFT.done, exit: D.RIFT.exit ? { x: D.RIFT.exit.x, y: D.RIFT.exit.y, label: D.RIFT.exit.label } : null, goal: D.RIFT.goal(), roll: D.g.roll.a }; }); await snap('x6-exit');
  // the checkpoint: a fresh attempt starts on the orchid's edge with the guardian waking (set as if it had risen and the party fell)
  await M(() => { const R = window.__pp.riftState().r13; R.done = ''; R.lk = R.run; }); await stage(2); await run(1.0);
  res.retry = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; return { boss: !!S, mode: S && S.mode, ck: S && S.ck, mons: D.mons.filter(m => !m.dead && !m.boss && !m.optional).length, me: [+D.me.x.toFixed(1), +D.me.y.toFixed(1)] }; });
  await run(3.0); await snap('x7-retry'); res.retryB = await A();
  // the skip: the scene ends at a tap
  await M(() => { window.R13_XOTH.test.skipIntro(); }); await run(0.5); await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_XOTH.S; window.R13_XOTH.test.setBars(1); window.R13_XOTH.test.expose(5); D.hitMon(S.m, S.barHP * 3, { noCrit: true }); }); await run(1.0);
  await M(() => window.R13_XOTH.test.skip()); await run(0.4); res.skip = await M(() => { const D = window.__pp.arc.game._dbg; return { S: !!window.R13_XOTH.S, exit: !!D.RIFT.exit }; });
  console.log(JSON.stringify(res, null, 0)); console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
