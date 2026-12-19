// v591 AR: what the armour costs. (1) PetGL.draw of one pet, armour off and on, 300 frames each, alternating blocks;
// (2) a matched Tower sequence (floor 12, same seed, god mode, the pet walking a fixed loop), 15 s armour off then 15 s on,
// frame times from requestAnimationFrame; the armour's draw calls per frame. SwiftShader (no GPU): relative numbers only.
// usage: node tests/_armour-perf.js
const L = require('./_armour-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  const micro = await page.evaluate(async () => { const P = window.__pp, st = P.st, f = st.forms[st.stage - 1], cv = document.createElement('canvas'); cv.width = 240; cv.height = 300; const c = cv.getContext('2d');
    window.__forcePetGL = true; let okN = 0; const D = self.ARMOUR.BY_ID.armour_aegis, one = arm => { c.setTransform(1, 0, 0, 1, 120, 280); c.clearRect(-120, -280, 240, 300); return P.PetGL.draw(c, f, 1.2, { t: performance.now() / 1000 }, { lite: true, arm }); };
    for (let i = 0; i < 200 && !one(D); i++) await new Promise(r => setTimeout(r, 30));
    for (let i = 0; i < 30; i++) { one(D); one(null); }
    const T = { off: [], on: [] };
    for (let b = 0; b < 6; b++) for (const k of ['off', 'on']) { const arm = k === 'on' ? D : null; for (let i = 0; i < 50; i++) { const t0 = performance.now(); if (one(arm)) okN++; c.getImageData(0, 0, 1, 1); T[k].push(performance.now() - t0); } }
    const q = (a, p) => { const s = a.slice().sort((x, y) => x - y); return Math.round(s[Math.floor(p * (s.length - 1))] * 1000) / 1000; };
    return { off: { med: q(T.off, 0.5), p95: q(T.off, 0.95) }, on: { med: q(T.on, 0.5), p95: q(T.on, 0.95) }, n: T.on.length, drawn: okN }; }); await page.evaluate(() => { window.__forcePetGL = false; });
  await page.evaluate(() => { const P = window.__pp, st = P.st; st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
  await page.waitForTimeout(3000);
  const seq = async on => page.evaluate(async on => { const P = window.__pp, st = P.st, A = self.ARMOUR; if (on) A.equip(st, st.arms.find(a => a.d === 'armour_aegis').u); else A.takeOff(st);
    const D = P.arc.game._dbg, me = D.me, x0 = me.x, y0 = me.y, ft = [], d0 = P.PetGL.armStats.draws; let last = 0, n = 0; const t0 = performance.now();
    await new Promise(res => { const step = t => { if (last) ft.push(t - last); last = t; n++; const k = Math.floor((t - t0) / 1500) % 4; if (D.steerTo) D.steerTo(x0 + [3, 0, -3, 0][k], y0 + [0, 3, 0, -3][k]); if (t - t0 < 7500) requestAnimationFrame(step); else res(); }; requestAnimationFrame(step); });
    const q = p => { const s = ft.slice().sort((a, b) => a - b); return Math.round(s[Math.floor(p * (s.length - 1))] * 10) / 10; };
    return { on, ft, frames: ft.length, med: q(0.5), p95: q(0.95), armDrawsPerFrame: Math.round((P.PetGL.armStats.draws - d0) / Math.max(1, n) * 100) / 100 }; }, on);
  await seq(false);   // (a warm-up: the game's visual quality settles)
  const A = [], B = []; for (let i = 0; i < 2; i++) { A.push(await seq(false)); B.push(await seq(true)); }
  const agg = X => { const ft = X.flatMap(x => x.ft).sort((a, b) => a - b), q = p => Math.round(ft[Math.floor(p * (ft.length - 1))] * 10) / 10; return { frames: ft.length, med: q(0.5), p95: q(0.95), armDrawsPerFrame: X.map(x => x.armDrawsPerFrame) }; };
  const off = agg(A), on = agg(B);
  console.log(JSON.stringify({ micro, tower: { off, on }, tex: await page.evaluate(() => window.__pp.PetGL.armStats.tex), errors: errors.slice(0, 3) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
