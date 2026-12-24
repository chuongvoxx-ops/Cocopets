// The Belfry's modelled brood (31b5) in the game: each stage's kinds set round the pet, their poses, the hall's gnawers and rollers; prints the picture memory and errors.
//   HTML=test.html OUT=dir node tests/_belhd-mons.js [stage ...]      OLD=1: the old sprites for comparison    LOW=1: fewer effects
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/belmons'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, lowFx: !!process.env.LOW, init: process.env.OLD ? () => { window.__AF_GL = 1; window.__HD = 0; } : () => { window.__AF_GL = 1; } }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const stats = async s => console.log(s, JSON.stringify(await D(() => ({ b: window.BEL_MONS && window.BEL_MONS.stats(), m: window.HD && window.HD.mem() }))));
  const ring = (mode) => D(mode => { const D = window.__pp.arc.game._dbg, me = D.me, L = []; if (D.banners) D.banners.length = 0; const pick = { crawler: 4, leech: 2, reeflantern: 2 }; const lead = {}; const all = D.mons.filter(m => pick[m.type] != null && !m.dead);
    const P = [[-2.3, -1.6], [2.2, -1.2], [-2.4, 1.2], [2.0, 1.6], [0.2, -2.9], [-0.9, 2.7], [0.9, -1.6], [2.9, 0.3], [-3.0, -0.2], [-1.4, -3.6], [1.9, -3.4]]; let k = 0;
    for (const t of ['crawler', 'leech', 'reeflantern']) { const A = all.filter(m => m.type === t && !m.calLeader && !m.holds).slice(0, pick[t]), Ld = all.find(m => m.type === t && m.calLeader); if (Ld) A.push(Ld); for (const m of A) { const p = P[k++ % P.length]; m.x = me.x + p[0]; m.y = me.y + p[1]; m.aggro = true; m.maxhp = m.hp = 1e7; m.spd0 = m.spd; m.dmg = 0; L.push(m); if (mode === 'hold') { m.pinch = 0; } } }
    for (const m of D.mons) if (!L.includes(m) && !m.boss && Math.hypot(m.x - me.x, m.y - me.y) < 9) { m.x = -40; m.y = -40; } return L.length; }, mode);
  for (const s of want.length ? want : [0, 3, 6]) { const t0 = Date.now(); await start(s); await runG(0.6); console.log('ready in', Date.now() - t0); await stats('loaded');
    if (s === 1) { for (const [B, x, y, secs] of [['W', 24.5, 58, [6, 2.5]], ['N', 52.5, 27, [2, 2.6, 1.2]], ['E', 82, 57, [3.4, 1.2]]]) { if (B !== 'W') await start(1); await D(() => { const L = window.BEL_MONS ? window.BEL_MONS.jobs(window.HD.ctx()) : []; for (const j of L) j(); }); if (B === 'W') await stats('warmed');
      await D(([B, x, y]) => { const D = window.__pp.arc.game._dbg, o = D.RIFT.objs.find(o => o.kind === 'belgate' && o.B === B); o.use(o); D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; if (D.banners) D.banners.length = 0; }, [B, x, y]); let k = 0; for (const q of secs) { await runG(q + (k ? 0 : 3)); await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await shot(`1-${B}${k++}`); } await stats(B); } }
    else { await D(() => { const L = window.BEL_MONS ? window.BEL_MONS.jobs(window.HD.ctx()) : []; for (const j of L) j(); }); await stats('warmed'); console.log('set', await ring()); await runG(0.5); await shot(s + '-a'); await runG(1.0); await shot(s + '-b'); await ring(); await runG(0.9); await shot(s + '-c');
      await D(() => { const D = window.__pp.arc.game._dbg; let i = 0; for (const m of D.mons) if (window.BEL_MONS && window.BEL_MONS.TY[m.type] && Math.hypot(m.x - D.me.x, m.y - D.me.y) < 6) { if (i++ % 2) { m.stun = 3; } else { D.X && 0; m.hp = 1; } } D.hitAll && D.hitAll(); });
      await runG(0.4); await shot(s + '-d'); }
    await stats('after'); }
  console.log('errors', errors.slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
