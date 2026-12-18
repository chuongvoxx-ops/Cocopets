// (v576 YG) Rift 13 · Sadness's guardian: Yog-Sothoth, The All Knowing. Reaches the stone platform at Mirror Lake (the 200 beaten),
// screenshots the rise, each attack's warning and blow, every phase (health forced): the 200 Witnesses (199 vs 200, the execution at
// expiry), Fourfold Condemnation (three vs four marks passed, one by touching its post), the four corners and the three corner
// patterns, End of All Creation (cancelled by its death; then, on a retry from the checkpoint, completed: the run ends); checks the
// rules and that no page error occurs.
// HTML=/tmp/yog.html OUT=/tmp/yog node tests/_r13-yog.js   (GL=1: the GPU pictures on SwiftShader)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/yog'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844), ONLY = process.env.ONLY || '';
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Yog|GLM|shader|program/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  await page.addInitScript(gl => { window.__R13_GL = 0; window.__YOG_GL = 0; window.__R13_NOBUDGET = 1; window.__YOG_SNAPGL = gl; }, !!process.env.GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 5, done: '' }; });
  // (SwiftShader draws the GPU model slowly after a long first compile: the fight runs on the 2D picture and each screenshot, with
  // GL=1, switches the GPU model on for a few frames)
  const snap = async n => { const gl = !!process.env.GL; if (gl) { await M(() => { window.__YOG_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (gl) await M(() => { window.__YOG_GL = 0; }); console.log('snap', n, gl ? 'gl' : '2d'); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const Y = () => M(() => { const S = window.R13_YOG.S; if (!S) return null; return { mode: S.mode, phase: S.phase, pct: +(S.m.hp / S.m.maxhp * 100).toFixed(2), acts: S.acts.map(a => a.kind), m: { x: +S.m.x.toFixed(2), y: +S.m.y.toFixed(2) }, A: S.A,
    wit: S.wit ? { made: S.wit.made, list: S.wit.list.length, alive: S.wit.list.filter(q => !q.dead).length, killed: S.wit.killed, timerOn: S.wit.timerOn, left: +S.wit.left.toFixed(1), done: S.wit.done, exec: !!S.wit.exec, frozen: S.wit.list.filter(q => !q.dead && q.yogFrozen).length } : null,
    cond: S.cond ? { left: +S.cond.left.toFixed(1), done: S.cond.done, marks: S.cond.marks.map(k => k.kind + ':' + (k.on ? 'on' : '-')), res: S.cond.res } : null,
    fin: S.fin ? { left: +S.fin.left.toFixed(1), done: !!S.fin.done } : null, corner: S.corner.at, stat: S.stat, gpu: window.R13_YOG_GL.info() }; });
  const hit = f => M(f => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; window.R13_YOG.test.setFrac(f); D.hitMon(S.m, S.m.maxhp * 0.02); }, f);
  const res = {};
  await stage(3); await run(0.8);
  res.start = await M(() => { const D = window.__pp.arc.game._dbg; const Ym = (D.M.marks.Y || [])[0]; return { mons: D.mons.filter(m => !m.dead).length + (D.g.reserve || []).length, goal: D.RIFT.goal(), Y: Ym ? { x: Ym.x, y: Ym.y } : null, tile: Ym ? [0, 1, 2].map(k => D.tileAt ? 0 : 0) : null }; });
  // the two hundred beaten: rings of light draw in, Yog-Sothoth rises
  await M(() => { const D = window.__pp.arc.game._dbg, Ym = D.M.marks.Y[0]; D.me.x = Ym.x; D.me.y = Ym.y + 4; for (const m of D.mons.concat(D.g.reserve || [])) { if (!m.dead && !m.boss) { m.hp = 0; m.dead = true; } } if (D.g.reserve) D.g.reserve.length = 0; });
  await run(0.4); res.began = await Y(); if (!res.began) { console.log('NO BOSS', JSON.stringify(res)); console.log('errors', errors); await b.close(); process.exit(1); }
  const A0 = res.began.A, hold = [A0.cx + 1.5, A0.y1 - 2.5];
  await run(2.4, hold); await snap('y01-rising'); await run(2.0, hold); await snap('y02-risen'); await run(2.0, hold);
  res.p1 = await Y(); await M(() => window.R13_YOG.test.noAI(true)); await run(0.5, hold); await snap('y03-phase1');
  // every attack alone: its warning, then its blow
  for (const k of ['gaze', 'ruin', 'abyss', 'future']) { await M(k => window.R13_YOG.test.act(k), k); await run(k === 'gaze' ? 1.5 : k === 'future' ? 1.6 : 1.2, k === 'future' ? null : hold); await snap(`y1-${k}-tell`); await run(k === 'abyss' ? 0.75 : 0.9, k === 'future' ? null : hold); await snap(`y1-${k}-hit`); await run(1.8, hold); }
  res.hits1 = (await Y()).stat.hits;
  // Phase II: exactly 200 Witnesses; 199 down is not enough; expiry: frozen, joined, the execution; the survivor thaws; the 200th
  await hit(0.76); await run(0.4, hold); res.p2 = await Y(); await run(3.2, hold); res.p2out = await Y(); await snap('y2-witnesses');
  res.hold50 = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; S.m.hp = S.m.maxhp * 0.52; D.hitMon(S.m, S.m.maxhp * 0.2); return +(S.m.hp / S.m.maxhp * 100).toFixed(2); });
  await M(() => window.R13_YOG.test.killWit(199)); await run(0.4, hold); res.w199 = await Y();
  await M(() => window.R13_YOG.test.witLeft(0.3)); await run(0.8, hold); res.wExpire = await Y(); await snap('y2-frozen-joined');
  await run(1.8, hold); res.wExec = await Y(); await snap('y2-execution'); await run(1.6, hold); res.wThaw = await Y();
  await M(() => window.R13_YOG.test.killWit()); await run(0.5, hold); res.w200 = await Y(); await snap('y2-gone');
  // Phase III: four tethers; three passed (one by touching its post), one left: KO; then a fresh condemnation with all four: none
  await hit(0.49); await run(0.6, hold); res.p3 = await Y(); await run(1.0, hold); await snap('y3-tethers');
  const post = await M(() => { const S = window.R13_YOG.S; const p = S.posts[0]; return { x: p.x, y: p.y, kind: p.kind }; });
  await run(0.6, [post.x, post.y + 0.3]); res.touch = await Y(); await run(0.4, [post.x, post.y + 0.3]); await snap('y3-passed-one');
  await M(k => { const S = window.R13_YOG.S; for (const p of S.posts) if (p.kind !== k && p !== S.posts[1]) window.R13_YOG.test.passMark(p.kind); }, post.kind); await run(0.6, hold); res.three = await Y(); await snap('y3-three');
  res.hold25 = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; S.m.hp = S.m.maxhp * 0.27; D.hitMon(S.m, S.m.maxhp * 0.2); return +(S.m.hp / S.m.maxhp * 100).toFixed(2); });
  const ko0 = (await Y()).stat.ko; await M(() => window.R13_YOG.test.condLeft(0.2)); await run(0.6, hold); res.condFail = await Y(); res.condFailKO = res.condFail.stat.ko - ko0; await snap('y3-condemned');
  await run(1.5, hold); await M(() => window.R13_YOG.test.cond()); for (let k = 0; k < 4; k++) await M(k => window.R13_YOG.test.passMark(k), k); const ko1 = (await Y()).stat.ko; await M(() => window.R13_YOG.test.condLeft(0.2)); await run(0.6, hold); res.condOK = await Y(); res.condOKKO = res.condOK.stat.ko - ko1; await snap('y3-endured');
  // Phase IV: the four corners and the three corner patterns
  await run(1.6, hold); await hit(0.24); await run(0.5, hold); res.p4 = await Y();
  for (const i of [0, 1, 2, 3]) { await M(i => window.R13_YOG.test.corner(i), i); await run(1.0, hold); if (i === 1) await snap('y4-announce'); await run(1.6, hold); res['corner' + i] = (await Y()).m; await snap(`y4-corner${i}`); }
  for (const k of ['revelation', 'crossing', 'annihilation']) { await M(k => window.R13_YOG.test.act(k), k); await run(k === 'annihilation' ? 1.6 : 1.3, k === 'annihilation' ? null : hold); await snap(`y4-${k}-tell`); await run(k === 'crossing' ? 1.3 : 1.4, k === 'annihilation' ? null : hold); await snap(`y4-${k}-b`); await run(2.5, hold); }
  // Phase V: End of All Creation; its death cancels the cast
  await hit(0.095); await run(0.6, hold); res.p5 = await Y(); await M(() => window.R13_YOG.test.noAI(false)); await run(3, hold); await snap('y5-cast'); res.p5b = await Y();
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; window.R13_YOG.test.setFrac(0.005); D.hitMon(S.m, S.m.maxhp * 0.1); }); await run(1.6, hold); await snap('y6-falling'); await run(4.5, hold); await snap('y6-fallen');
  res.end = await M(() => { const D = window.__pp.arc.game._dbg; return { S: !!window.R13_YOG.S, done: D.RIFT.done, exit: D.RIFT.exit ? { x: D.RIFT.exit.x, y: D.RIFT.exit.y, label: D.RIFT.exit.label } : null, goal: D.RIFT.goal(), over: !!D.g.over, wits: D.mons.filter(m => !m.dead && m.yogWit).length, ck: window.__pp.riftState().r13.yk }; });
  // the checkpoint: a fresh attempt starts at the platform with it rising (set again as if it had risen and the party fell)
  await M(() => { window.__pp.riftState().r13.yk = window.__pp.riftState().r13.run; }); await stage(3); await run(1.0);
  res.retry = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; return { boss: !!S, mode: S && S.mode, phase: S && S.phase, pct: S && Math.round(S.m.hp / S.m.maxhp * 100), mons: D.mons.filter(m => !m.dead && !m.boss).length, wit: S && !!S.wit, cond: S && !!S.cond, me: [+D.me.x.toFixed(1), +D.me.y.toFixed(1)] }; });
  await run(5.5); await snap('y7-retry');
  // End of All Creation completed: the run ends (whatever the pet does)
  await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; S.phase = 4; S.m.hp = S.m.maxhp * 0.2; window.R13_YOG.test.setFrac(0.095); D.hitMon(S.m, 1); }); await run(0.5); res.p5r = await Y();
  await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 3; D.me.y = 56; D.me.inv = 99; window.R13_YOG.test.finLeft(0.3); }); await run(0.8); res.wipe = await M(() => { const D = window.__pp.arc.game._dbg, S = window.R13_YOG.S; return { stat: S && S.stat.wipe, over: !!D.g.over, dead: !!D.me.dead }; }); await snap('y8-end');
  console.log(JSON.stringify(res, null, 0)); console.log('errors', errors.length, errors.slice(0, 8)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
