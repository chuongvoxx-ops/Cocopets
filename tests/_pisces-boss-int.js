// (PB) integration: the real Pisces gate (20zj) hands its dais to the real PISCES_BOSS: from the checkpoint, onto the dais, the boss's
// intro, a few moves and an orb wave inside the gate's own arena, every blow lit, a win (X.winStage once). HTML=... node tests/_pisces-boss-int.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
(async () => { const OUT = process.env.OUT || '/tmp/pbint'; require('fs').mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n')[1]));
  page.on('console', m => { if (m.type() === 'warning' && /Leviathan/.test(m.text())) errors.push(m.text()); });
  await page.addInitScript(() => { window.__NG_GL = 0; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a); let fails = 0; const ok = (k, v, i) => { if (!v) fails++; console.log((v ? 'pass ' : 'FAIL ') + k + (v ? '' : ' ' + JSON.stringify(i))); };
  await M(() => { const P = window.__pp; P.quickStart('Bot'); if (P.closeSheet) P.closeSheet(); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 80; for (const id of ['belfry', 'garden', 'dunes', 'sepulchre', 'aurora', 'yuggoth', 'library', 'moon']) P.riftState().seals[id] = 1; P.riftState().gck = P.riftState().gck || {}; P.riftState().gck.moon = 1; P.openMap(); P.dun.setMapTab('rift', true); P.startGate('moon'); });
  await page.waitForFunction(() => window.__pp.arc.state === 'ready', null, { timeout: 600000 }); await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
  const run = (s, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, t0 = performance.now(); while (performance.now() - t0 < s * 1000) { await new Promise(r => requestAnimationFrame(r)); if (!D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; } } } }, [s, hold]);
  await run(1.5); await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 20.5; D.me.y = 27.5; }); await run(0.8); await M(() => { const D = window.__pp.arc.game._dbg; D.me.x = 20.5; D.me.y = 19; D.me.vx = D.me.vy = 0; }); await run(2.5);
  let s = await M(() => window.PISCES_BOSS.test.state()); ok('on the dais the real boss begins in the gate\'s arena', s && s.arena.cx === 20.5 && s.arena.cy === 14.5 && s.arena.R === 10.5, s && s.arena);
  await page.screenshot({ path: OUT + '/i0-intro.png' }); await M(() => window.PISCES_BOSS.test.skipIntro()); await run(1.0, [20.5, 18]);
  for (const k of ['surge', 'hail', 'breach', 'wall']) { await M(k => window.PISCES_BOSS.test.force(k), k); await run(k === 'wall' ? 9 : 5.5, [20.5, 18]); await page.screenshot({ path: `${OUT}/i-${k}.png` }); }
  await M(() => window.PISCES_BOSS.test.orbs('rings')); await run(6, null);
  const h = await M(() => window.PISCES_BOSS.test.hits()); ok('blows landed, every one inside its lit warning', h.length > 0 && h.every(x => x.lit), h.filter(x => !x.lit));
  s = await M(() => window.PISCES_BOSS.test.state()); ok('the fight runs (goal from the boss)', s.mode === 'fight', s.mode); console.log('goal', await M(() => document.getElementById('arcGoal').textContent));
  await M(() => { const P = window.__pp, D = P.arc.game._dbg, S = window.PISCES_BOSS.test.S, w0 = S.X.winStage; window.__w = 0; S.X.winStage = function () { window.__w++; return w0.apply(this, arguments); }; S.m.hp = 1; D.hitMon(S.m, 1e9, { flat: true }); });
  await run(11); const w = await M(() => ({ w: window.__w, won: window.__pp.arc.game && window.__pp.arc.game._dbg.g.won, st: window.__pp.arc.state })); ok('the win: X.winStage once, the stage won', w.w === 1 && (w.won || w.st === 'end'), w);
  console.log('errors', errors.length, errors.slice(0, 4)); await b.close(); process.exit(fails || errors.length ? 1 : 0); })();
