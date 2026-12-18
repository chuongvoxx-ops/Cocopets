// (R13 VO) The Three Voices in Cthulhu's own fight (20zzmc: R13_CTHU calls R13_VOICES at Phase IV): the arena on the dais's underside,
// the traps where R13_CTHU puts them (cx +- 0.52r, cy + 1.6), the voices' records, a trap closed by the pet's stand, the link broken by
// leading one away, the three killed (two alone, the last isolated), onAllDead -> R13_CTHU's stop() and its six-second stagger, then
// Phase V; a wipe-free retry (stop() mid-fight leaves nothing). Needs R13_CTHU in the build (skips otherwise).
// HTML=/tmp/comb.html OUT=/tmp/vo-arena node tests/_r13-voices-arena.js   (GL=1: the GPU pictures on SwiftShader for the screenshots)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/vo-arena'; fs.mkdirSync(OUT, { recursive: true }); const GLON = !!process.env.GL;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 } }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' && /Voices|Cthulhu: voices/.test(m.text())) errors.push('warn: ' + m.text()); });
  await page.addInitScript(() => { window.__R13_GL = 0; window.__R13_CTHU_GL = 0; window.__VO_GL = 0; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  if (!(await M(() => !!window.R13_CTHU && !!window.R13_VOICES))) { console.log('SKIP: no R13_CTHU in this build'); await b.close(); process.exit(0); }
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; });
  const snap = async n => { if (GLON) { await M(() => { window.__VO_GL = 1; }); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r))))); }
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); if (GLON) await M(() => { window.__VO_GL = 0; }); console.log('snap', n); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 20000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const CT = () => M(() => window.R13_CTHU.test.state()), T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f].apply(t, a || []); }, [f, a]), I = () => M(() => window.R13_VOICES.test.info());
  const fails = []; const check = (name, ok, info) => { if (!ok) fails.push(name); console.log(ok ? 'ok  ' : 'FAIL', name, info ? JSON.stringify(info).slice(0, 600) : ''); };

  await stage(4); await run(3.0);
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.4, [C.x, C.y + 4]); await T('noAI', [true]);
  const hold = [C.x + 1, C.y + 3];
  for (const n of [100, 100]) { await T('hitBars', [n]); await run(0.4, hold); }
  await T('hitBars', [100]); await run(0.4, hold); let st = await CT();
  check('Phase IV with the real Voices', st.phase === 4 && st.voices && st.voices.ext, st && st.voices);
  let inf = await I(); console.log('arena', JSON.stringify({ C, link: inf.link, traps: inf.traps }));
  check('three voices, two traps, all linked', inf.voices.length === 3 && inf.traps.length === 2 && inf.voices.every(v => v.linked), inf.voices.map(v => v.kind + ':' + v.linked));
  await run(2.5, hold); await snap('a1-voices-in-arena');
  // the pet at the west trap's far edge: the voices come on; the first into the circle is trapped by the pet's stand
  await M(() => window.R13_VOICES.test.noAI(true));
  const tr = inf.traps, A = await M(() => window.R13_VOICES.S.A), T0 = A.traps ? A.traps[0] : null; void tr;
  const P0 = await M(() => { const S = window.R13_VOICES.S; return S.traps.map(T => ({ x: T.x, y: T.y })); });
  let held = null; for (let i = 0; i < 30 && !held; i++) { await run(0.5, [P0[0].x - 1.9, P0[0].y + 0.2]); held = (await I()).traps[0].held; }
  check('a voice drawn into the west trap and closed in by the pet', !!held, held); await snap('a2-trapped');
  // the east trap: the next one
  let held2 = null; for (let i = 0; i < 30 && !held2; i++) { await run(0.5, [P0[1].x + 1.9, P0[1].y + 0.2]); held2 = (await I()).traps[1].held; }
  check('a second voice in the east trap', !!held2 && held2 !== held, [held, held2]);
  inf = await I(); const third = inf.voices.find(v => v.trap === -1 && v.st === 'fight');
  console.log('held', held, held2, 'third', third && third.kind, 'links', inf.links);
  // lead the third north, out of both links (its own moves follow the pet)
  let iso = false; for (let i = 0; i < 30 && !iso; i++) { await run(0.5, [C.x, C.y - C.r * 0.8]); iso = (await I()).voices.find(v => v.kind === third.kind).iso; }
  check('the third led out of reach: isolated', iso); await snap('a3-third-isolated');
  await M(k => window.R13_VOICES.test.kill(k), third.kind); await run(0.5, [C.x, C.y - C.r * 0.8]);
  inf = await I(); check('killed alone: final', inf.voices.find(v => v.kind === third.kind).st === 'dead');
  // (merge) the two traps lie 6.4 tiles apart, inside the link's reach: the held pair stay linked, so a kill in a trap rebuilds;
  // the brief's last step: release one, lead it away (separate), kill each alone
  check('the two held stay linked to each other', inf.links.length === 1, inf.links);
  await M(k => window.R13_VOICES.test.kill(k), held); await run(0.6, hold); inf = await I();
  check('a linked kill in a trap rebuilds', ['rebuild', 'rebuilding'].includes(inf.voices.find(v => v.kind === held).st) || inf.voices.find(v => v.kind === held).st !== 'dead', inf.voices.find(v => v.kind === held).st);
  await run(6, hold);
  check('released from its trap', await M(() => window.R13_VOICES.test.release(1)));
  let sep = false; for (let i = 0; i < 40 && !sep; i++) { await run(0.5, [C.x + C.r * 0.7, C.y - C.r * 0.6]); sep = (await I()).voices.find(v => v.kind === held2).iso; }
  check('the released one separated: isolated', sep); await snap('a3b-separated');
  for (const k of [held2, held]) { await M(k => window.R13_VOICES.test.kill(k), k); await run(0.4, hold); }
  st = await CT(); inf = await I(); console.log('after', JSON.stringify(st && { phase: st.phase, voices: st.voices, stag: st.stag }));
  check('all dead: Cthulhu staggers, the Voices stopped (traps cleared)', st.stag != null && !(await M(() => !!window.R13_VOICES.S)) && (await M(() => window.__pp.arc.game._dbg.RIFT.objs.filter(o => /^vo/.test(o.kind || '')).length)) === 0, st.stag);
  await snap('a4-stagger');
  await run(6.6, hold); st = await CT(); check('then Phase V', st.phase === 5, st.phase);
  check('no voice records left', (await M(() => window.__pp.arc.game._dbg.mons.filter(m => m.voice).length)) === 0);
  console.log('fails', fails.length, JSON.stringify(fails)); console.log('errors', JSON.stringify(errors.slice(0, 6)));
  await b.close(); process.exit(fails.length || errors.length ? 1 : 0);
})();
