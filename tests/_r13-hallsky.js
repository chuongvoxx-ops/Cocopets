// (R13 HS) the Hall of Three Doors' backdrop beside the three stages' own: GPU screenshots from the gameplay camera, for comparing
// the hall's neon city with Fear's cliff town, Love's rainforest and Sadness's drowned town (and checking a polish of the hall).
// HTML=... OUT=... TAG=after [ONLY=hall|hall,fear,love,sad] [VW=390 VH=844] node tests/_r13-hallsky.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13hs', TAG = process.env.TAG || 'after', ONLY = (process.env.ONLY || 'hall,fear,love,sad').split(','); fs.mkdirSync(OUT, { recursive: true });
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await b.newPage({ viewport: { width: +(process.env.VW || 390), height: +(process.env.VH || 844) }, deviceScaleFactor: +(process.env.DPR || 1) }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(0, 3).join(' | ')));
  await page.addInitScript(() => { window.__R13_GL = 1; window.__R13_NOBUDGET = 1; window.__AZA_GL = 0; window.__XOTH_GL = 0; window.__YOG_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + process.env.HTML); await page.waitForFunction(() => window.__pp, null, { timeout: 180000 });
  const M = (f, a) => page.evaluate(f, a);
  await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100;
    for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
  const snap = async n => { await page.screenshot({ path: `${OUT}/${TAG}-${n}.png`, timeout: 0 }); console.log('snap', n); };
  const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
  const enter = async (stage, r13) => { await M(([s, r]) => { const P = window.__pp; P.riftState().r13 = r; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = s; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', s); }, [stage, r13]);
    for (let k = 0; k < 1200; k++) { const st = await M(() => window.__pp.arc.state); if (st === 'ready') break; if (errors.length) { console.log('ERR', errors.slice(0, 4)); await b.close(); process.exit(1); } await page.waitForTimeout(500); }
    await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
    await M(() => { const D = window.__pp.arc.game._dbg; if (D.mons) for (const m of D.mons) m.frozen = true; });
    // (the GPU pictures: wait for the hall's city and dais, or a stage's scenery, to be made)
    for (let k = 0; k < 2400; k++) { const r = await M(s => { if (s === 0) { const H = window.R13_HALL; if (!H || !H.live) return true; const S = H.stats; return S.city && S.gl && S.daisDone && /\|g$/.test(S.cityKey); }
      const SC = s === 1 ? window.R13_FEAR_SCENE : s === 2 ? window.R13_LOVE_SCENE : window.R13_SAD_SCENE; if (!SC || !SC.stats) return true; const S = SC.stats; return !S.pending; }, stage); if (r) break; await run(0.25); }
    await run(2.0); await M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; if (D.mons) for (const m of D.mons) if (!m.boss) m.dead = true; }); await run(0.6); };
  const at = async (x, y, secs) => { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; }, [x, y]); await run(secs || 1.2); };
  const res = { tag: TAG };
  if (ONLY.includes('hall')) { await enter(0, { run: 0, die: 0, done: '' });
    res.hall = await M(() => { const H = window.R13_HALL; return H ? H.stats : null; });
    await snap('hall-start'); await at(16.5, 9.6); await snap('hall-doors'); await at(6.5, 15.5); await snap('hall-west'); await at(27.5, 17.5); await snap('hall-east'); await at(16.5, 26.5); await snap('hall-south');
    const ft = await M(async () => { const ts = []; let last = performance.now(); for (let i = 0; i < 90; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; } ts.sort((a, b) => a - b); return { med: +ts[45].toFixed(1), p90: +ts[81].toFixed(1) }; });
    res.hallFrame = ft; }
  const ST = { fear: 1, love: 2, sad: 3 };
  for (const k of ['fear', 'love', 'sad']) { if (!ONLY.includes(k)) continue; await enter(ST[k], { run: 1, die: 1, done: '' });
    await snap(k + '-start'); const me = await M(() => { const D = window.__pp.arc.game._dbg; return [D.me.x, D.me.y]; }); res[k] = me; }
  res.errors = errors; console.log(JSON.stringify(res)); console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3))); await b.close(); process.exit(errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
