// (v580) Rift 13: the camera turns all the way round: on ceilings, walls and through every gravity well's flight the pet stays upright on screen
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13'; fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1 }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(gl => { window.__R13_GL = gl; window.__R13_NOBUDGET = 1; }, +(process.env.GL || 0));
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(gl => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; if (gl) window.__NG_GL = 1; }, !!process.env.GL);
  const snap = async n => { await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 600; k++) { const stt = await M(() => window.__pp.arc.state); if (k % 30 === 5) console.log('state', k, stt); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 6000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const res = {};
  // (v580) the camera turns all the way: on every surface the pet stands upright on screen, through every well's flight and every fold
  // probe: the pet's on-screen turn = its surface angle (petSurf) - the camera's roll; it must be ~0 once settled, and during a flight
  const probe = () => M(() => { const D = window.__pp.arc.game._dbg, R = D.RIFT, s = R && R.petSurf ? R.petSurf() : 0, a = D.g.roll.a; const d = Math.atan2(Math.sin(s - a), Math.cos(s - a)); return { surf: +s.toFixed(3), roll: +a.toFixed(3), screen: +d.toFixed(3), x: +D.me.x.toFixed(1), y: +D.me.y.toFixed(1) }; });
  const fly = async (tag, mark) => { await M(m => { const D = window.__pp.arc.game._dbg, w = D.M.marks[m][0]; D.me.x = w.x; D.me.y = w.y; for (const q of D.mons) q.frozen = 99; }, mark);
    await run(0.12); await M(() => window.__pp.arc.game.key('jump', true));   // (R13 TV: touching a well no longer launches: a fresh Jump press (TRAVERSE) does)
    const seq = []; for (let i = 0; i < 9; i++) { await run(0.22); const p = await probe(); seq.push(p); if (i === 2 || i === 4) await snap(`${tag}-mid${i}`); } await run(1.2); seq.push(await probe()); await snap(`${tag}-land`); return seq; };
  for (const [st, tag, wellsList] of [[1, 'fear', ['a', 'c']], [2, 'love', ['a', 'c']], [3, 'sad', ['a', 'c']]]) {
    await stage(st); await run(1.0); res[tag] = {};
    for (const w of wellsList) res[tag][w] = await fly(tag + '-' + w, w);
  }
  // Fear's wall (the cliff face, PI/2) and the awning fold; Love's trunk and vine; Sadness's wall
  await stage(1); await run(0.8);
  for (const [n, x, y] of [['fear-wall', 35, 9], ['fear-awning', 26, 9], ['fear-drop', 39, 16]]) { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; for (const q of D.mons) q.frozen = 99; }, [x, y]); await run(1.6); res[n] = await probe(); await snap(n); }
  let bad = 0; for (const k in res) { const v = res[k]; const last = Array.isArray(v) ? v[v.length - 1] : (v.screen != null ? v : null); if (last && Math.abs(last.screen) > 0.05) bad++; if (!Array.isArray(v) && v.screen == null) for (const w in v) { const L = v[w]; for (const p of L) if (Math.abs(p.screen) > 0.05) bad++; } }
  console.log(JSON.stringify(res)); console.log('notUpright', bad); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
