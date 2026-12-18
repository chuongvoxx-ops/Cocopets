// (R13 RM) Rift 13 · the guardians' rooms in their GPU pictures: each room (Fear 5, Love 6, Sadness 7) entered, its guardian risen, a
// screenshot with the guardian's live model on (as the boss tests do: the fight runs on the 2D picture, each screenshot switches the
// GPU model on for a few frames); the scenery (the dungeon's backdrop, its folded city, its rims) baked on the GPU throughout.
// HTML=/tmp/rooms-gl.html OUT=/tmp/rooms-gl node tests/_r13-rooms-shots.js   (a copy keeping only the rooms' shader blocks is enough:
// AZ-FEAR-MAT, R13S-FEAR-SCENE-MAT, FC-FEAR-CITY-MAT, XO-LOVE-MAT, LS-LOVE-SCENE-MAT, FL-LOVE-CITY-MAT, YG-SAD-MAT, SS-SAD-SCENE-MAT, FS-SAD-CITY-MAT)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/rooms-gl'; fs.mkdirSync(OUT, { recursive: true });
  const W = +(process.env.W || 390), H = +(process.env.H || 844), ONLY = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : [5, 6, 7];
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: W, height: H }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.addInitScript(() => { window.__R13_GL = 1; window.__AZA_GL = 0; window.__XOTH_GL = 0; window.__YOG_GL = 0; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; P.riftState().r13 = { run: 1, die: 1, done: '' }; });
  const FLAG = { 5: '__AZA_GL', 6: '__XOTH_GL', 7: '__YOG_GL' }, BOSS = { 5: 'R13_AZA', 6: 'R13_XOTH', 7: 'R13_YOG' };
  const snap = async (n, i) => { const t0 = Date.now(); await M(k => { window[k] = 1; }, FLAG[i]); await M(() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(() => requestAnimationFrame(r)))));
    await page.screenshot({ path: `${OUT}/${n}.png`, timeout: 0 }); await M(k => { window[k] = 0; }, FLAG[i]); console.log('snap', n, ((Date.now() - t0) / 1000).toFixed(0) + 's'); };
  const stage = async i => { await M(i => { const P = window.__pp; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = i; P.riftState().r13.done = ''; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', i); }, i);
    for (let k = 0; k < 1200; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(1000); } await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 }); await page.waitForTimeout(400); };
  const run = (secs, hold) => M(async ([s, hold]) => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (window.__pp.arc.state === 'play' && D.g.t - g0 < s && performance.now() - t0 < s * 30000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) { D.me.hp = D.ST.hp; if (hold && !D.me.ride) { D.me.x = hold[0]; D.me.y = hold[1]; D.me.vx = D.me.vy = 0; } } } }, [secs, hold || null]);
  const info = {};
  for (const i of ONLY) {
    const t0 = Date.now(); await stage(i); console.log('stage', i, 'ready in', ((Date.now() - t0) / 1000).toFixed(0), 's');
    await run(0.5); await snap(`room${i}-arrive`, i);
    await run(1.5); const B = await M(k => { const S = window[k] && window[k].S; if (!S) return null; return { C: S.C || null, A: S.A || null }; }, BOSS[i]);
    const hold = !B ? null : i === 7 ? [(B.A.x0 + B.A.x1) / 2 + 1, B.A.y1 - 2.2] : i === 6 ? [B.C.x + 0.6, B.C.y + 5.2] : [B.C.x + 1.2, B.C.y + 3.8];
    await run(i === 6 ? 7.5 : 5.5, hold); await M(k => { try { window[k].test.noAI(true); } catch (e) {} }, BOSS[i]); await run(1.2, hold);
    await snap(`room${i}-guardian`, i);
    info[i] = await M(() => { const D = window.__pp.arc.game._dbg, sc = [window.R13_FEAR_SCENE, window.R13_LOVE_SCENE, window.R13_SAD_SCENE].map(s => s && s.stats ? { gl: s.stats.gl, pics: s.stats.pics } : null); return { biome: D.F.biome, scenes: sc, goal: D.RIFT.goal() }; });
  }
  console.log(JSON.stringify(info)); console.log('errors', errors.length, errors.slice(0, 6)); await b.close(); process.exit(errors.length ? 1 : 0);
})();
