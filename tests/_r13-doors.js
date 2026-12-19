// (R13 DR) the Hall of Three Doors' doors in 3D (20zzm1d R13_DOORS drawn by 20zzm1 R13_HALL): proof of their depth.
// STUDIO=1: each door rendered close up and turned (front, three-quarter, side, back three-quarter, from above), in its states (locked,
//   opening, open, cleared) and its opening in six poses from the gameplay camera, on a neutral backdrop: studio-<door>.png, open-<door>.png.
// GAME=1: the doors from the gameplay camera in the hall (locked, the opening as it plays, open, cleared), with the pool's reflection,
//   checks (the parts move as they open; the card hides the frame's back; the states differ in light), and the frame's cost on a phone
//   viewport while a door opens (live) and while still (kept): game-*.png and a JSON line.
// HTML=... OUT=... [STUDIO=1] [GAME=1] [VW=390 VH=844] node tests/_r13-doors.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const fs = require('fs'), path = require('path');
(async () => {
  const OUT = process.env.OUT || '/tmp/r13doors'; fs.mkdirSync(OUT, { recursive: true }); const DO_S = !!process.env.STUDIO, DO_G = !!process.env.GAME || !process.env.STUDIO;
  const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--disable-gpu-watchdog'] });
  const page = await b.newPage({ viewport: { width: +(process.env.VW || 390), height: +(process.env.VH || 844) }, deviceScaleFactor: 1 }); const errors = [];
  page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  page.on('console', m => { if (m.type() === 'warning' || m.type() === 'error') { const t = m.text(); if (/R13|HALL|GLM|shader/i.test(t)) { console.log('console', t.slice(0, 400)); errors.push(t.slice(0, 200)); } } });
  await page.addInitScript(() => { window.__R13_GL = 1; window.__R13_NOBUDGET = 1; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  const T0 = Date.now(), lg = s => console.log(((Date.now() - T0) / 1000).toFixed(0) + 's ' + s);
  await page.goto('file://' + path.resolve(process.env.HTML)); await page.waitForFunction(() => window.__pp, null, { timeout: 600000 });
  const M = (f, a) => page.evaluate(f, a);
  const save = (n, url) => fs.writeFileSync(path.join(OUT, n), Buffer.from(url.split(',')[1], 'base64'));
  const res = {};
  if (DO_S) {
    for (const id of ['fear', 'love', 'sad']) {
      const r = await M(async id => { const H = window.R13_HALL, D3 = H.test.door3; let ok = false; for (let k = 0; k < 60 && !ok; k++) { ok = !!D3.model(id); if (!ok) await new Promise(q => setTimeout(q, 2000)); } if (!ok) return { err: 'no model' };
        const T = 64, CW = Math.round(T * 7.2), CH = Math.round(T * 8.4);
        const cells = [['locked · front', 'shut', 0, 0, 0.22], ['opening · front', 'open', 0.4, 0, 0.22], ['open · front', 'open', 1, 0, 0.22], ['cleared · front', 'done', 1, 0, 0.22], ['open · above (play)', 'open', 1, 0, null],
          ['locked · 3/4', 'shut', 0, 0.75, 0.3], ['open · 3/4', 'open', 1, 0.75, 0.3], ['open · side', 'open', 1, 1.5, 0.2], ['locked · side', 'shut', 0, -1.5, 0.2], ['open · back 3/4', 'open', 1, 2.5, 0.35]];
        const NC = 5, cv = document.createElement('canvas'); cv.width = CW * NC; cv.height = (CH + 24) * Math.ceil(cells.length / NC); const c = cv.getContext('2d'), ms = [];
        for (let i = 0; i < cells.length; i++) { const [lab, st, u, yaw, elev] = cells[i], x = (i % NC) * CW, y = Math.floor(i / NC) * (CH + 24) + 24;
          c.save(); c.beginPath(); c.rect(x, y, CW, CH); c.clip(); const g = c.createLinearGradient(0, y, 0, y + CH); g.addColorStop(0, '#120A2A'); g.addColorStop(0.62, '#2A1650'); g.addColorStop(0.63, '#0B1412'); g.addColorStop(1, '#16221E'); c.fillStyle = g; c.fillRect(x, y, CW, CH);
          c.strokeStyle = 'rgba(255,210,122,.25)'; c.lineWidth = 1; for (let k = 1; k < 6; k++) { c.beginPath(); c.moveTo(x, y + CH * 0.63 + k * k * 4); c.lineTo(x + CW, y + CH * 0.63 + k * k * 4); c.stroke(); }
          const t0 = performance.now(), X = x + CW / 2, Y = y + CH * (elev == null ? 0.8 : 0.86); const okd = D3.draw(c, X, Y, T, id, st, 1.3, { u, yaw, elev: elev == null ? null : elev, noLabel: 1 }); ms.push(Math.round(performance.now() - t0));
          c.restore(); c.fillStyle = '#FFFFFF'; c.font = 'bold 14px sans-serif'; c.fillText(lab + (okd ? '' : ' (FAILED)'), x + 6, y - 7); }
        // the opening, from the gameplay camera, in six poses
        const ow = Math.round(T * 5.6), oh = Math.round(T * 6.4), o2 = document.createElement('canvas'); o2.width = ow * 6; o2.height = oh + 24; const g2 = o2.getContext('2d'); g2.fillStyle = '#0B1412'; g2.fillRect(0, 0, o2.width, o2.height);
        for (let i = 0; i < 6; i++) { const u = i / 5; g2.save(); g2.beginPath(); g2.rect(i * ow, 24, ow, oh); g2.clip(); const gg = g2.createLinearGradient(0, 24, 0, oh); gg.addColorStop(0, '#140C30'); gg.addColorStop(0.55, '#2A1650'); gg.addColorStop(0.56, '#0C1513'); gg.addColorStop(1, '#16221E'); g2.fillStyle = gg; g2.fillRect(i * ow, 24, ow, oh);
          D3.draw(g2, i * ow + ow / 2, 24 + oh * 0.78, T * 0.8, id, 'open', 1.3 + i * 0.5, { u, elev: null, yaw: 1e-6, noLabel: 1 }); g2.restore(); g2.fillStyle = '#FFF'; g2.font = 'bold 14px sans-serif'; g2.fillText('u = ' + u.toFixed(1), i * ow + 6, 17); }
        const S = H.stats; return { url: cv.toDataURL('image/png'), url2: o2.toDataURL('image/png'), ms, tris: D3.model(id).tris, parts: D3.model(id).parts.length, door3Ms: +(S.door3Ms || 0).toFixed(1) }; }, id);
      if (r.err) { lg(id + ' ' + r.err); continue; } save(`studio-${id}.png`, r.url); save(`open-${id}.png`, r.url2); delete r.url; delete r.url2; res['studio_' + id] = r; lg(id + ' ' + JSON.stringify(r)); }
  }
  if (DO_G) {
    await M(() => { const P = window.__pp; P.quickStart('Bot'); P.st.dun.god = true; P.st.energy = 100; P.st.dlv = 100; P.st.unlockAll = true; for (const p of P.partyPets()) p.dlv = 100; for (const id of ['belfry','garden','dunes','sepulchre','aurora','yuggoth','library','moon','basilica','colours','choir','threshold']) P.riftState().seals[id] = 1; window.__PRELOAD_MORE = 0; window.__GLM_WARM = 0; });
    const run = secs => M(async s => { const D = window.__pp.arc.game._dbg, g0 = D.g.t, t0 = performance.now(); while (D.g.t - g0 < s && performance.now() - t0 < s * 8000) { await new Promise(r => requestAnimationFrame(r)); if (D.me && !D.me.dead) D.me.hp = D.ST.hp; } }, secs);
    const hall = async r13 => { await M(r => { const P = window.__pp; P.riftState().r13 = r; const w = document.getElementById('giftWrap'); if (w) w.hidden = true; if (P.arc.open) P.closeArcade(true); P.st.energy = 100; P.riftState().prog.rlyeh = 0; P.openMap(); P.dun.setMapTab('rift', true); P.startRift('rlyeh', 0); }, r13);
      for (let k = 0; k < 900; k++) { const stt = await M(() => window.__pp.arc.state); if (stt === 'ready') break; if (errors.length > 3) break; await page.waitForTimeout(500); }
      await M(() => window.__pp.beginPlay()); await page.waitForFunction(() => window.__pp.arc.state === 'play', null, { timeout: 600000 });
      for (let k = 0; k < 1800; k++) { const r = await M(() => { const H = window.R13_HALL; if (!H || !H.live) return true; const S = H.stats; return S.city && S.gl && S.daisDone && /\|g$/.test(S.cityKey); }); if (r) break; await run(0.5); }
      await M(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); };
    const at = async (x, y, secs) => { await M(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; }, [x, y]); await run(secs || 1.0); };
    const snap = async n => { await page.screenshot({ path: `${OUT}/game-${n}.png`, timeout: 0 }); };
    const anim = () => M(() => window.R13_HALL.test.door3.anim());
    const perf = () => M(async () => { const ts = []; let last = performance.now(); for (let i = 0; i < 40; i++) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); ts.push(t - last); last = t; } ts.sort((a, b) => a - b); return { med: +ts[20].toFixed(1), p90: +ts[36].toFixed(1) }; });
    // 1. a fresh run: all three locked (the pet below the doors, then at each side door)
    await hall({ run: 0, die: 0, done: '' }); await at(16.5, 9.2, 1.2); await snap('locked-love'); await at(9.6, 13.2, 1.0); await snap('locked-fear'); await at(23.4, 13.2, 1.0); await snap('locked-sad'); await at(16.5, 14.5, 0.6); await snap('locked-wide');
    res.locked = await anim();
    // 2. the roll opens Fear: the pulse, then the jaw unlocks (live), then still (kept); the frame's cost through both
    await at(9.6, 13.2, 0.2);
    await M(() => { const P = window.__pp, H = window.R13_HALL, S = H.live.S, D = P.arc.game._dbg, R = P.riftState().r13; R.die = 0; R.done = ''; S.rollT = -1; S.opened = null; H.live.seenOpen = null; const o = D.RIFT.objs.find(q => q.use && q.r === 1.7); if (o) { o.label = 'Roll the die'; o.used = false; o.ch = 0; } window.__rnd0 = Math.random; Math.random = () => 0.02; D.me.x = 16.5; D.me.y = 19.3; });
    await run(1.0); await M(() => { Math.random = window.__rnd0; }); await run(1.25); await at(9.6, 13.2, 0.0);
    const live0 = await M(() => window.R13_HALL.stats.door3Live || 0);
    await run(1.1); await snap('fear-opening-1'); res.perfLive = await perf(); await snap('fear-opening-2'); await run(0.4); await snap('fear-opening-3');
    await run(2.5); await snap('fear-open'); res.perfStill = await perf();
    res.fear = { anim: await anim(), live: (await M(() => window.R13_HALL.stats.door3Live || 0)) - live0 };
    await at(16.5, 18.6, 0.8); await snap('fear-pool');
    // 3. the return after Fear: Fear cleared, Love opens on entry; Sadness locked
    await hall({ run: 1, die: 1, done: 'f' }); await at(16.5, 9.2, 0.6); await snap('love-opening'); await run(1.2); await snap('love-opening-2'); await run(2.0); await snap('love-open'); await at(9.6, 13.2, 0.8); await snap('fear-cleared');
    await at(16.5, 18.6, 0.6); await snap('love-pool');
    // 4. the second return: Sadness opens (rain rising), Fear and Love cleared
    await hall({ run: 1, die: 1, done: 'fl' }); await at(23.4, 13.2, 0.6); await run(1.4); await snap('sad-opening'); await run(2.6); await snap('sad-open'); await at(16.5, 9.2, 0.6); await snap('love-cleared');
    res.sad = await anim();
    // the frame's cost with the 3D doors off (v585's doors) at the same spot, for comparison
    await at(16.5, 14.0, 1.0); res.perfOn = await perf(); await M(() => { window.__R13_DOORS3 = 0; }); await run(0.8); res.perfOff = await perf(); await snap('v585-doors'); await M(() => { window.__R13_DOORS3 = 1; }); await run(0.5);
    res.stats = await M(() => { const S = window.R13_HALL.stats; return { door3Bakes: S.door3Bakes, door3Live: S.door3Live, door3Ms: +(S.door3Ms || 0).toFixed(1), bakeMs: Math.round(S.bakeMs), mb: S.mb }; });
    res.checks = { lockedAllShut: ['fear', 'love', 'sad'].every(id => res.locked[id] && res.locked[id].st === 'shut' && res.locked[id].u === 0), fearOpened: res.fear.anim.fear && res.fear.anim.fear.u === 1, fearLive: res.fear.live > 3, sadOpen: res.sad.sad && res.sad.sad.u === 1 && res.sad.love.st === 'done' };
  }
  console.log(JSON.stringify(res));
  const bad = res.checks ? Object.values(res.checks).filter(v => !v).length : 0;
  console.log('errors', errors.length, errors.slice(0, 6)); console.log('bad', bad); await b.close(); process.exit(errors.length || bad ? 1 : 0);
})();
