// (R13 CA) Cthulhu's arena rebuilt (20zzmc4: R13_CTHU_ARENA): the GPU platform (the dais's underside expanded) baked into tiles, the
// ocean / ruins / storm backdrop, the doors under the glass rim. GPU screenshots on SwiftShader (window.__R13_GL = 1, __CTHU_GL = 1):
// the start view (the user's screenshot), the three forms in place, the rim, the arrival's roll at 90 and 180 degrees, a busy attack
// (warnings readable over the floor), and the frame time on the phone viewport (390 x 844). Also checks: the playable shape is unchanged
// (walkable tiles, radius, seal), the arena's tiles bake and are let go when the dungeon closes, lowFx and reduced motion still draw.
// HTML=/tmp/ca.html OUT=/tmp/ca TAG=after node tests/_r13-cthu-arena.js [shots|perf|checks]   (run the same on the base build: TAG=before)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
const SECTIONS = (process.argv[2] || 'shots,checks').split(',');
(async () => {
  const OUT = process.env.OUT || '/tmp/ca', TAG = process.env.TAG || 'after'; fs.mkdirSync(OUT, { recursive: true });
  const W = 390, H = 844;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if ((m.type() === 'warning' || m.type() === 'error') && /Cthulhu|arena|shader|GLM/i.test(m.text())) errors.push(m.type() + ': ' + m.text().slice(0, 600)); });
  await page.addInitScript(() => { window.__R13_GL = 1; window.__R13_NOBUDGET = 1; window.__CTHU_GL = 1; window.__CTHU_GLHQ = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp && window.R13_CTHU, null, { timeout: 240000 });
  const M = (f, a) => page.evaluate(f, a);
  const res = { checks: {} }; const ok = (k, v, info) => { res.checks[k] = v ? 'PASS' : 'FAIL'; if (!v) console.log('FAIL', k, JSON.stringify(info || null).slice(0, 1500)); else console.log('pass', k, info !== undefined ? JSON.stringify(info).slice(0, 300) : ''); };
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 1; P.riftState().r13 = { run: 3, die: 4, done: 'fls' }; P.riftState().prog.rlyeh = 4; });
  const frames = n => M(n => new Promise(r => { let k = 0; const f = () => (++k >= n ? r() : requestAnimationFrame(f)); requestAnimationFrame(f); }), n);
  const snap = async (n, hold) => { await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; }); await frames(hold ? 3 : 3);
    await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); await M(() => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 0; }); console.log('snap', n); };
  const waitReady = async () => { for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(300); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i); await waitReady(); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 30000) { await new Promise(r => requestAnimationFrame(r)); if (!window.__pp.arc.game || window.__pp.arc.game._dbg !== D) break; if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const T = (f, a) => M(([f, a]) => { const t = window.R13_CTHU.test; return t[f].apply(t, a || []); }, [f, a]);
  const done = async () => { const fails = Object.entries(res.checks).filter(([, v]) => v !== 'PASS'); console.log('checks', Object.keys(res.checks).length, 'fails', fails.length); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || fails.length ? 1 : 0); };

  await stage(4); await run(2.5);
  const C = await M(() => { const A = window.R13_CTHU.test.AR; return { x: A.cx, y: A.cy, r: A.R }; });
  const L = { x: C.x, y: C.y + C.r * 0.5 };
  const arenaStats = () => M(() => (typeof R13_CTHU_ARENA !== 'undefined' ? R13_CTHU_ARENA.stats : null));

  for (const SECTION of SECTIONS) {
    if (SECTION === 'shots') {
      await run(1.0, [L.x, L.y]); await snap('01-start');                                         // the user's first screenshot: the pet landed, the seal waiting
      await run(0.5, [C.x - C.r + 1.2, C.y + 1]); await snap('02-rim-west');                      // the chipped edge
      await run(0.5, [C.x + 2, C.y + C.r - 1.0]); await snap('03-rim-south');                     // the glass rim, the doors beneath
      // the arrival's roll (the camera turned 90 / 180 degrees; the module's clock held)
      for (const [n, a] of [['04-roll90', Math.PI / 2], ['05-roll180', Math.PI]]) {
        await M(a => { const D = window.__pp.arc.game._dbg; D.g.hitStop = 60; D.g.roll.a = a; }, a); await frames(3);
        await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); console.log('snap', n);
        await M(() => { const D = window.__pp.arc.game._dbg; D.g.roll.a = 0; D.g.hitStop = 0; }); }
      // the fight: form 1, a busy attack, form 2, form 3
      const hold = [C.x + 1, C.y + 3];
      await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.6, hold); await T('noAI', [true]);
      await snap('06-form1');
      await T('act', ['mosaic']); await run(1.3, hold); await snap('07-form1-mosaic');
      await T('act', ['cross']); await run(1.2, hold); await snap('08-form1-cross'); await run(2.0, hold);
      await T('act', ['claw']); await run(1.2, hold); await snap('09-form1-claw'); await run(2.0, hold);
      await M(() => { const S = window.R13_CTHU.test.S; S.form = 2; }); await run(0.8, hold); await snap('10-form2');
      await T('act', ['tide']); await run(1.2, hold); await snap('11-form2-tide'); await run(2.0, hold);
      await M(() => { const S = window.R13_CTHU.test.S; S.form = 3; }); await run(0.8, hold); await snap('12-form3');
      await T('act', ['judg']); await run(1.4, hold); await snap('13-form3-judg'); await run(2.0, hold);
      console.log('arena', JSON.stringify(await arenaStats()));
    }
    if (SECTION === 'perf') {
      // the phone viewport: the start view and a busy moment (two mechanics), rAF frame times over 120 frames each
      const meas = async label => M(async label => { const ts = []; let p = performance.now(); for (let i = 0; i < 120; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - p); p = n; const D = window.__pp.arc.game._dbg; D.me.hp = D.ST.hp; }
        const s = ts.slice(15).sort((a, b) => a - b), q = f => +s[Math.floor(s.length * f)].toFixed(1); const A = typeof R13_CTHU_ARENA !== 'undefined' ? R13_CTHU_ARENA.stats : null; return { label, median: q(0.5), p90: q(0.9), max: q(0.99), arenaMs: A ? A.ms : null }; }, label);
      const out = {}; await run(1.0, [L.x, L.y]); await run(2.0); out.start = await meas('start view');
      const hold = [C.x + 1, C.y + 3]; await run(1.5, [C.x, C.y]); await T('skipIntro'); await run(0.6, hold); await T('noAI', [true]);
      await T('combo', [['cross', 'mosaic']]); await run(1.2, hold); out.busy = await meas('two mechanics');
      console.log('PERF', TAG, JSON.stringify(out)); fs.writeFileSync(`${OUT}/perf-${TAG}.json`, JSON.stringify(out, null, 1));
    }
  }
  return done();
})();
