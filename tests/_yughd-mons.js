// Rift 6's modelled brood (395b) in the game: a pack round the pet in every pose, leaders among them, dashes, pods, beams, missiles, shafts, eggs, cells, the fallen; which kinds live on the stage; memory, errors.
//   HTML=test.html OUT=dir DPR=1.5 node tests/_yughd-mons.js <one stage: 0 3 7>      OLD=1 the old look    LOW=1 fewer effects
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/yugmons'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 50, dpr: +process.env.DPR || 1.5, lowFx: !!process.env.LOW, init: `window.__AF_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'yuggoth'; ${process.env.OLD ? 'window.__HD = 0;' : ''}` }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await runG(0.05); await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const stats = async s => console.log(s, JSON.stringify(await D(() => ({ m: window.YUG_MONS && window.YUG_MONS.stats(), kit: window.HD && window.HD.mem() }))));
  const ring = s => D(s => { const D = window.__pp.arc.game._dbg, me = D.me, X = window.HD.ctx() ? window.HD.ctx().X : null; if (!X) return 'no X'; let n = 0; for (const m of D.mons) if (!m.boss && !m.still && Math.hypot(m.x - me.x, m.y - me.y) < 12) { m.x = -40; m.y = -40; }
    const A3 = [['sparkmite', -1.8, -1.0], ['sparkmite', 1.9, -1.6], ['sparkmite', -2.6, 1.4], ['sparkmite', 2.8, 2.6, 1], ['hullwing', -2.8, -3.0], ['hullwing', 3.0, 0.4], ['hullwing', 0.8, -5.0, 1], ['coilsentry', -3.2, 3.0], ['coilsentry', 2.9, -3.6], ['mechhound', 0.2, 3.2], ['mechhound', -3.4, -0.6], ['mechhound', 1.6, -3.0, 1], ['warmech', 0.2, -3.4]];
    const P = s === 0 ? A3.concat([['chargecell', -1.2, 2.2], ['chargecell', 2.0, 4.2]]) : s === 7 ? A3.concat([['mechegg', -1.4, 2.4], ['mechegg', 2.2, 4.2], ['eggling', 0.8, 1.6], ['eggling', -0.8, 1.9]]) : A3;
    for (const [t, x, y, ld] of P) { const p = X.freeSpot(me.x + x, me.y + y, 0.4) || { x: me.x + x, y: me.y + y }, m = X.spawnMon(t, p.x, p.y, { aggro: true, elite: !!ld, pack: 9900 }); if (!m) continue; m.aggro = true; m.hdTest = 1; m.dmg = 0; m.cd = 0.3 + 0.6 * Math.random(); if (t !== 'chargecell' && t !== 'mechegg') m.maxhp = m.hp = 1e7; n++; }
    return n; }, s);
  for (const s of want.length ? want : [0]) { const t0 = Date.now(); await start(s); await runG(1.5); console.log('ready in', Date.now() - t0); await stats('loaded'); console.log('kinds on the stage', JSON.stringify(await D(() => { const D = window.__pp.arc.game._dbg, n = {}; for (const m of D.mons) n[m.type || 'boss'] = (n[m.type || 'boss'] || 0) + 1; return n; })));
    console.log('set', await ring(s)); for (const [n, t] of [['a', 0.35], ['b', 0.5], ['c', 0.4], ['d', 0.5], ['e', 0.9], ['f', 1.4], ['g1', 0.7]]) { await runG(t); await shot(s + '-' + n); }
await D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X; for (const m of D.mons) if (m.type === 'chargecell' && Math.hypot(m.x - D.me.x, m.y - D.me.y) < 6) { X.hitMon(m, 1e9, {}); break; } }); await runG(0.12); await shot(s + '-h1'); await runG(0.25); await shot(s + '-h2');
    const hit = () => D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X; for (const m of D.mons) if (m.hdTest && !m.dead && m.hp === 1) (X.hitMon || D.hitMon)(m, 50, {}); });
    await D(() => { const D = window.__pp.arc.game._dbg; let i = 0; for (const m of D.mons) if (m.hdTest && !m.dead) { if (i++ % 2) m.stun = 3; else { m.hp = 1; m.guardFn = null; } } }); await runG(0.1); await hit(); await runG(0.3); await shot(s + '-g');
    await stats('after'); }
  console.log('errors', errors.slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
