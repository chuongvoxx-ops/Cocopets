// Rift 5's modelled brood (385b) in the game: a pack round the pet in every pose, leaders among them, the wind lanes, the shields, the frost, the crystals, the fallen; which kinds live on the stage; memory, errors.
//   HTML=test.html OUT=dir DPR=1.5 node tests/_aurhd-mons.js <one stage: 0 1 3 4 6 7>      OLD=1 the old look    LOW=1 fewer effects
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/aurmons'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 50, dpr: +process.env.DPR || 1.5, lowFx: !!process.env.LOW, init: `window.__AF_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'aurora'; ${process.env.OLD ? 'window.__HD = 0;' : ''}` }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await runG(0.05); await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const stats = async s => console.log(s, JSON.stringify(await D(() => ({ m: window.AUR_MONS && window.AUR_MONS.stats(), kit: window.HD && window.HD.mem() }))));
  const ring = s => D(s => { const D = window.__pp.arc.game._dbg, me = D.me, X = window.HD.ctx() ? window.HD.ctx().X : null; if (!X) return 'no X'; let n = 0; for (const m of D.mons) if (!m.boss && !m.still && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x = -40; m.y = -40; }
    const A3 = [['rimescuttler', -1.6, -1.0], ['rimescuttler', 1.7, -1.5], ['rimescuttler', -2.6, 1.0], ['rimescuttler', 0.2, 3.0], ['rimescuttler', 2.8, 2.6, 1], ['veilray', -2.8, -3.0], ['veilray', 3.0, 0.4], ['veilray', 0.8, -5.0, 1], ['frostlantern', -3.2, 2.8], ['frostlantern', 2.9, -3.4], ['frostlantern', -1.0, -4.4, 1]];
    const P = s === 7 ? [['yeti', -2.4, -2.0], ['yeti', 2.6, -1.0], ['yeti', -1.0, 3.2], ['yeti', 3.2, 2.8, 1], ['icegolem', 0.2, -2.6], ['icegolem', -3.4, 0.8], ['icegolem', 3.0, -4.4, 1], ['rimescuttler', 1.4, 1.6], ['veilray', -2.8, -4.4], ['frostlantern', 0.8, -5.0]] : s === 0 ? A3.concat([['aurcrystal', 0.4, -3.4]]) : A3;
    for (const [t, x, y, ld] of P) { const p = X.freeSpot(me.x + x, me.y + y, 0.4) || { x: me.x + x, y: me.y + y }, m = X.spawnMon(t, p.x, p.y, { aggro: true, elite: !!ld, pack: 9900 }); if (!m) continue; m.aggro = true; m.hdTest = 1; m.dmg = 0; m.cd = 0.3 + 0.6 * Math.random(); m.maxhp = m.hp = 1e7; n++; }
    return n; }, s);
  for (const s of want.length ? want : [0]) { const t0 = Date.now(); await start(s); await runG(1.5); console.log('ready in', Date.now() - t0); await stats('loaded'); console.log('kinds on the stage', JSON.stringify(await D(() => { const D = window.__pp.arc.game._dbg, n = {}; for (const m of D.mons) n[m.type || 'boss'] = (n[m.type || 'boss'] || 0) + 1; return n; })));
    console.log('set', await ring(s)); for (const [n, t] of [['a', 0.35], ['b', 0.5], ['c', 0.4], ['d', 0.5], ['e', 0.9], ['f', 1.4], ['g1', 0.7]]) { await runG(t); await shot(s + '-' + n); }
    if (s === 0) for (const k of [0.7, 0.4, 0.1]) { await D(k => { for (const m of window.__pp.arc.game._dbg.mons) if (m.type === 'aurcrystal') m.hp = m.maxhp * k; }, k); await runG(0.2); await shot('0-ice-' + k); }
    const hit = () => D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X; for (const m of D.mons) if (m.hdTest && !m.dead && m.hp === 1) (X.hitMon || D.hitMon)(m, 50, {}); });
    await D(() => { const D = window.__pp.arc.game._dbg; let i = 0; for (const m of D.mons) if (m.hdTest && !m.dead) { if (i++ % 2) m.stun = 3; else { m.hp = 1; m.guardFn = null; } } }); await runG(0.1); await hit(); await runG(0.3); await shot(s + '-g');
    await stats('after'); }
  console.log('errors', errors.slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
