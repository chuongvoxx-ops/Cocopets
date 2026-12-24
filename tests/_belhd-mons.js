// The Belfry's modelled brood (31b5) in the game: each stage's kinds set round the pet, their poses, the hall's gnawers and rollers; prints the picture memory and errors.
//   HTML=test.html OUT=dir node tests/_belhd-mons.js [stage ...]      OLD=1: the old sprites for comparison    LOW=1: fewer effects
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/belmons'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, lowFx: !!process.env.LOW, init: process.env.OLD ? () => { window.__AF_GL = 1; window.__HD = 0; } : () => { window.__AF_GL = 1; } }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const stats = async s => console.log(s, JSON.stringify(await D(() => ({ dpr: window.__pp.arc.dpr, b: window.BEL_MONS && window.BEL_MONS.stats(), m: window.HD && window.HD.mem() }))));
  /* a pack made round the pet (they do no harm and do not fall) */
  const ring = () => D(() => { const D = window.__pp.arc.game._dbg, me = D.me, X = window.HD.ctx() ? window.HD.ctx().X : null, L = []; if (D.banners) D.banners.length = 0; for (const m of D.mons) if (!m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 11) { m.x = -40; m.y = -40; if (m.hdTest) m.dead = true; }
    const P = [['crawler', -1.7, -1.5], ['crawler', 1.9, -1.2], ['crawler', -1.9, 1.3], ['crawler', 0.3, -3.1, 1], ['leech', 2.4, 1.3], ['leech', -0.2, 2.5], ['reeflantern', -2.9, -2.8], ['reeflantern', 2.6, -3.0, 1], ['leech', -2.7, 3.1, 1], ['reeflantern', 3.0, 0.1], ['crawler', 1.7, 2.9]];
    const B = window.BEL || (X && X.BEL); if (!X || !B) return 'no X'; for (const [t, x, y, ld] of P) { const m = B.spawn(X, t, me.x + x, me.y + y, { aggro: true, count: false, pack: 9900 }); if (!m) continue; m.x = me.x + x; m.y = me.y + y; m.aggro = true; m.hdTest = 1; m.dmg = 0; m.maxhp = m.hp = 1e7; if (ld) { m.calLeader = true; m.r *= 1.5; } L.push(m); } return L.length; });
  for (const s of want.length ? want : [0, 3, 6]) { const t0 = Date.now(); await start(s); await runG(0.6); console.log('ready in', Date.now() - t0); await stats('loaded');
    if (s === 1) { for (const [B, x, y, secs] of [['W', 24.5, 58, [6, 2.5]], ['N', 52.5, 27, [2, 2.6, 1.2]], ['E', 82, 57, [3.4, 1.2]]]) { if (B !== 'W') await start(1); await D(() => { const L = window.BEL_MONS ? window.BEL_MONS.jobs(window.HD.ctx()) : []; for (const j of L) j(); }); if (B === 'W') await stats('warmed');
      await D(([B, x, y]) => { const D = window.__pp.arc.game._dbg, o = D.RIFT.objs.find(o => o.kind === 'belgate' && o.B === B), PS = D.RIFT.self.hall.PS; if (PS.sel && PS.sel !== B) D.RIFT.objs.find(o => o.kind === 'belgate' && o.B === PS.sel).use({}); o.use(o); D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; if (D.banners) D.banners.length = 0; }, [B, x, y]); let k = 0; for (const q of secs) { await runG(q + (k ? 0 : 3)); await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await shot(`1-${B}${k++}`); } await stats(B); } }
    else { await D(() => { const L = window.BEL_MONS ? window.BEL_MONS.jobs(window.HD.ctx()) : []; for (const j of L) j(); }); await stats('warmed'); console.log('set', await ring()); await runG(0.5); await shot(s + '-a'); await runG(1.0); await shot(s + '-b'); await ring(); await runG(0.9); await shot(s + '-c');
      await D(() => { const D = window.__pp.arc.game._dbg; let i = 0; for (const m of D.mons) if (window.BEL_MONS && window.BEL_MONS.TY[m.type] && Math.hypot(m.x - D.me.x, m.y - D.me.y) < 6) { if (i++ % 2) { m.stun = 3; } else { D.X && 0; m.hp = 1; } } D.hitAll && D.hitAll(); });
      await runG(0.4); await shot(s + '-d'); }
    await stats('after'); }
  console.log('errors', errors.slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
