// Rift 3's modelled brood (345b) in the game: a pack round the pet in every pose, leaders among them, what they throw up, the fallen; memory, errors.
//   RIFT=dunes HTML=test.html OUT=dir node tests/_dunhd-mons.js <one stage: 0 3 6>      OLD=1 the old look    LOW=1 fewer effects
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/dunmons'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, lowFx: !!process.env.LOW, init: `window.__AF_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'dunes'; ${process.env.OLD ? 'window.__HD = 0;' : ''}` }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await runG(0.05); await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const stats = async s => console.log(s, JSON.stringify(await D(() => ({ m: window.DUN_MONS && window.DUN_MONS.stats(), kit: window.HD && window.HD.mem() }))));
  const ring = s => D(s => { const D = window.__pp.arc.game._dbg, me = D.me, X = window.HD.ctx() ? window.HD.ctx().X : null, L = []; for (const m of D.mons) if (!m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x = -40; m.y = -40; if (m.hdTest) m.dead = true; }
    const P = s === 6 ? [['skelwar', -1.6, -0.9], ['skelwar', 1.3, 0.6], ['skelwar', -0.8, 1.6], ['skelwar', 2.6, -3.0, 1], ['skelarcher', 3.2, -1.2], ['skelarcher', -3.2, 1.6], ['skelarcher', 0.4, -4.6], ['skelarcher', -2.8, -3.6, 1], ['skitter', 2.7, 2.4], ['skitter', -2.4, 3.4]]
      : [['skitter', -1.2, -0.8], ['skitter', 1.7, -1.5], ['skitter', -2.6, 1.0], ['skitter', 0.2, 3.2, 1], ['grub', 1.2, 0.9], ['grub', -1.8, 2.4], ['grub', 3.0, 2.4, 1], ['manta', 2.9, -3.1], ['manta', -2.8, -3.0], ['manta', 0.2, -4.6, 1]];
    if (!X) return 'no X'; for (const [t, x, y, ld] of P) { const p = X.freeSpot(me.x + x, me.y + y, 0.4) || { x: me.x + x, y: me.y + y }, m = X.spawnMon(t, p.x, p.y, { aggro: true, elite: !!ld, pack: 9900 }); if (!m) continue; m.aggro = true; m.hdTest = 1; m.dmg = 0; m.cd = 0.4 * Math.random(); m.maxhp = m.hp = 1e7; L.push(m); } return L.length; }, s);
  for (const s of want.length ? want : [0]) { const t0 = Date.now(); await start(s); await runG(0.6); console.log('ready in', Date.now() - t0); await stats('loaded'); console.log('kinds on the stage', JSON.stringify(await D(() => { const D = window.__pp.arc.game._dbg, n = {}; for (const m of D.mons) n[m.type || 'boss'] = (n[m.type || 'boss'] || 0) + 1; return n; })));
    console.log('set', await ring(s)); for (const [n, t] of [['a', 0.35], ['b', 0.4], ['c', 0.4], ['d', 0.8], ['e', 1.2]]) { await runG(t); await shot(s + '-' + n); }
    const hit = () => D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X; for (const m of D.mons) if (m.hdTest && !m.dead && m.hp === 1) (X.hitMon || D.hitMon)(m, 50, {}); });
    await D(() => { const D = window.__pp.arc.game._dbg; let i = 0; for (const m of D.mons) if (m.hdTest && !m.dead) { if (i++ % 2) m.stun = 3; else { m.hp = 1; m.guardFn = null; } } }); await runG(0.1); await hit(); await runG(0.3); await shot(s + '-f');
    if (s === 6) { await runG(1.2); await shot('6-g-heaps'); await runG(1.4); await shot('6-h-rising'); await D(() => { for (const m of window.__pp.arc.game._dbg.mons) if (m.hdTest && !m.dead && m.rose) m.hp = 1; }); await hit(); await runG(0.3); await shot('6-i-fall'); }
    await stats('after'); }
  console.log('errors', errors.slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
