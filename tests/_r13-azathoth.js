// (v573 AZ) Rift 13 · Fear's guardian: Azathoth, The Eternal Chaos. Reaches the boss (the 200 beaten), screenshots the rise, every attack's
// warning, each of the five phases (health forced), the bound pair and a binding, the spring's hundred, the fall and the exit, the
// checkpoint on a retry; checks the phase rules (the shield, the link, the spring once, its healing cap) and that no page error occurs.
// HTML=/tmp/boss.html OUT=/tmp/aza node tests/_r13-azathoth.js   (GL=1: the GPU pictures on SwiftShader)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/aza'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844);
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Azathoth/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(gl => { window.__R13_GL = 0; window.__AZA_GL = 0; window.__R13_NOBUDGET = 1; window.__AZA_SNAPGL = gl; }, !!process.env.GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; });
  // (SwiftShader draws the GPU model at ~1.5 s a frame, after a ~10 min first compile: the fight runs on the 2D picture and each
  // screenshot, with GL=1, switches the GPU model on for two frames)
  const snap = async n => { const gl = !!process.env.GL; if (gl) { await M(() => { window.__AZA_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (gl) await M(() => { window.__AZA_GL = 0; }); console.log('snap', n, gl ? 'gl' : '2d'); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  // game seconds (the pet's health topped up; o.hold: the pet held at a place)
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const A = () => M(() => { const S = window.R13_AZA.S; if (!S) return null; return { mode: S.mode, phase: S.phase, bars: Math.ceil(S.m.hp / S.barHP - 1e-9), shield: !!S.shieldOn, acts: S.acts.map(a => a.kind), deb: S.deb.map(d => d.id + ':' + Math.round(d.left)), pair: S.pair ? { linked: S.pair.linked, broken: S.pair.broken, done: S.pair.done, hp: S.pair.list.map(p => Math.round(p.m.hp / p.m.maxhp * 100)), bound: S.pair.list.map(p => !!p.bound) } : null, spring: S.spring ? { made: S.spring.made, alive: S.spring.alive, dry: S.spring.dry } : null, C: S.C, m: { x: S.m.x, y: S.m.y }, gpu: window.R13_AZA_GL.info() }; });
  const res = {};
  await stage(1); await run(0.8);
  res.start = await M(() => { const D = window.__pp.arc.game._dbg; return { mons: D.mons.filter(m => !m.dead).length + (D.g.reserve || []).length, goal: D.RIFT.goal() }; });
  // the two hundred beaten: the lanterns pull to the sea, Azathoth rises
  await M(() => { const D = window.__pp.arc.game._dbg, G = D.M.marks.G[0]; D.me.x = G.x - 2; D.me.y = G.y + 3.5; for (const m of D.mons.concat(D.g.reserve || [])) { if (!m.dead && !m.boss) { m.hp = 0; m.dead = true; } } D.g.reserve.length = 0; });
  await run(0.4); res.began = await A(); if (!res.began) { console.log('NO BOSS', JSON.stringify(res)); console.log('errors', errors); await b.close(); process.exit(1); }
  const C = res.began.C, hold = [C.x + 1.2, C.y + 3.2];
  await run(1.6, hold); await snap('a01-rising'); await run(2.6, hold); await snap('a02-risen'); await run(1.8, hold);
  res.p1 = await A(); await M(() => window.R13_AZA.test.noAI(true)); await run(0.5, hold); await snap('a03-phase1');
  // every attack alone: its warning, then its impact
  for (const k of ['breath', 'maw', 'spiral', 'pulse', 'siphon']) { await M(k => window.R13_AZA.test.act(k), k); await run(k === 'breath' ? 1.1 : k === 'siphon' ? 1.6 : 0.85, hold); await snap(`a1-${k}-tell`); await run(1.1, hold); await snap(`a1-${k}-hit`); await run(1.6, hold); }
  // the second pulse (the outer area)
  await M(() => { const S = window.R13_AZA.S; S.pick = 2; window.R13_AZA.test.act('pulse'); }); await run(1.0, hold); await snap('a1-pulse-outer');
  await run(1.5, hold);
  // a debuff: its icon
  await M(() => { window.R13_AZA.test.debuff('heavy'); window.R13_AZA.test.debuff('wither'); }); await run(0.3, hold);
  // Phase II: the shield, the pair
  await M(() => window.R13_AZA.test.setBars(226)); await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; D.hitMon(S.m, S.barHP * 3); }); await run(0.3, hold);
  res.p2 = await A(); await run(2.2, hold); await snap('a2-shield-pair');
  // shielded: blows do nothing
  res.p2shield = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S, h0 = S.m.hp; D.hitMon(S.m, S.barHP * 5); return { before: Math.round(h0), after: Math.round(S.m.hp) }; });
  // a binding: the Leech led into the west anchor; the Colossus drawn far east (the link breaks), killed
  await M(() => { const S = window.R13_AZA.S, L = S.pair.list[1], a = S.anchors[0]; L.m.x = a.x + 0.3; L.m.y = a.y; }); await run(0.5, [C.x + 4, C.y + 1]);
  await M(() => { const S = window.R13_AZA.S, Co = S.pair.list[0]; Co.m.x = S.C.x + 5.5; Co.m.y = S.C.y + 1.5; }); await run(0.6, [C.x + 5.5, C.y + 3.5]);
  res.bind = await A(); await snap('a2-bound');
  res.regenOff = await M(async () => { const S = window.R13_AZA.S, Co = S.pair.list[0].m; Co.hp = Co.maxhp * 0.5; const h0 = Co.hp; await new Promise(r => setTimeout(r, 600)); return { linked: S.pair.linked, h0: Math.round(h0), h1: Math.round(Co.hp) }; });
  // reunion: the Colossus brought back next to the bound Leech: they heal each other again
  await M(() => { const S = window.R13_AZA.S, Co = S.pair.list[0].m, L = S.pair.list[1].m; Co.x = L.x + 1.5; Co.y = L.y + 0.5; }); await run(0.6, [C.x + 4, C.y + 3]);
  res.reunite = await M(() => { const S = window.R13_AZA.S; return { linked: S.pair.linked, hp: S.pair.list.map(p => Math.round(p.m.hp / p.m.maxhp * 100)) }; }); await snap('a2-reunited');
  await M(() => window.R13_AZA.test.killPair('colossus')); await run(0.8, hold); res.oneDead = await A(); await snap('a2-link-gone');
  await M(() => window.R13_AZA.test.killPair('leech')); await run(1.2, hold); res.shieldDown = await A(); await snap('a2-shield-down');
  // Phase III: the pairs and the catastrophe (its blows pierce)
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(151); D.hitMon(S.m, S.barHP * 2); }); await run(1.5, hold); res.p3 = await A();
  for (const k of ['breath+maw', 'spiral+pulse', 'siphon+maw']) { await M(k => window.R13_AZA.test.combo(k), k); await run(0.9, hold); await snap(`a3-${k.replace('+', '-')}`); await run(2.8, hold); }
  await M(() => window.R13_AZA.test.combo('cata')); await run(0.8, hold); await snap('a3-cata-a'); await run(0.9, hold); await snap('a3-cata-b'); await run(0.9, hold); await snap('a3-cata-c'); await run(2.0, hold);
  // Phase IV: exactly a hundred; the drain to its cap; dry when the last dies; never a second wave
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(46); D.hitMon(S.m, S.barHP * 2); }); await run(5, hold); res.p4 = await A(); await snap('a4-spring');
  res.drain = await M(async () => { const S = window.R13_AZA.S, b0 = S.m.hp / S.barHP; S.m.hp = S.barHP * 119; await new Promise(r => setTimeout(r, 2500)); return { b0: +b0.toFixed(1), capped: +(S.m.hp / S.barHP).toFixed(2) }; });
  await run(0.5, hold); await snap('a4-drain-cap');
  await M(() => window.R13_AZA.test.killSpring(99)); await run(0.4, hold); res.p4left1 = await A();
  await M(() => window.R13_AZA.test.killSpring()); await run(0.6, hold); res.p4dry = await A();
  res.dryHeal = await M(async () => { const S = window.R13_AZA.S, h0 = S.m.hp; await new Promise(r => setTimeout(r, 800)); return { same: Math.abs(S.m.hp - h0) < 1 }; });
  await snap('a4-dry');
  // back over 45 and down again: no second wave
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; S.m.hp = S.barHP * 60; }); await run(0.3, hold); await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; S.m.hp = S.barHP * 44; }); await run(0.5, hold); res.noSecond = await A();
  // Phase V
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(31); D.hitMon(S.m, S.barHP * 2); window.R13_AZA.test.noAI(false); }); await run(3, hold); res.p5 = await A(); await snap('a5-chaos'); await run(2.5, hold); await snap('a5-chaos-b');
  // the fall, and the way out
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; window.R13_AZA.test.setBars(1); D.hitMon(S.m, S.barHP * 3); }); await run(1.6, hold); await snap('a6-falling'); await run(4.5, hold); await snap('a6-fallen');
  res.end = await M(() => { const D = window.__pp.arc.game._dbg; return { S: !!window.R13_AZA.S, done: D.RIFT.done, exit: D.RIFT.exit ? { x: D.RIFT.exit.x, y: D.RIFT.exit.y, label: D.RIFT.exit.label } : null, goal: D.RIFT.goal(), mv: D.g.mvMods || null, ck: window.__pp.riftState().r13.fk }; });
  // the checkpoint: a fresh attempt starts at the cliff with the boss rising (set again as if it had risen and the party fell)
  await M(() => { window.__pp.riftState().r13.fk = window.__pp.riftState().r13.run; }); await stage(1); await run(1.0);
  res.retry = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_AZA.S; return { boss: !!S, mode: S && S.mode, mons: D.mons.filter(m => !m.dead && !m.boss).length, me: [+D.me.x.toFixed(1), +D.me.y.toFixed(1)] }; });
  await run(4.5); await snap('a7-retry');
  console.log(JSON.stringify(res, null, 0)); console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
