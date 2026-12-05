// v481 CE: A/B shots of one moment with parts of the environment's light toggled (diagnostic) -> shots/v481-CE/ab-<tag>-<n>.png
// env: HTML, SI (4), TAG, DPR (2)
const { open } = require('./_ce-lib');
(async () => {
  const T = await open({ dpr: +(process.env.DPR || 2), fast: true }), si = +(process.env.SI || 4), tag = process.env.TAG || 'x';
  await T.stage(si); await T.run(1.5, 10);
  await T.M(() => { const D = window.__pp.arc.game._dbg, me = D.me; let best = null, bd = 1e9; for (const p of D.propList || []) { if (p.kind !== 'glasscoral' && p.kind !== 'crystalarch') continue; const d = Math.hypot(p.x - me.x, p.y - me.y); if (d < bd) { bd = d; best = p; } } if (best) { me.x = best.x + 1.5; me.y = best.y + 1.5; }
    let i = 0; for (const m of D.mons) { if (m.dead || m.boss || m.type === 'prismcrystal') continue; const a = i * 2.4, r = 2.5 + (i % 5), x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (D.walkAt(Math.floor(x), Math.floor(y))) { m.x = x; m.y = y; } m.aggro = true; if (++i > 24) break; } });
  await T.run(1.2, 12);
  const sets = [['all', {}], ['nosky', { __CSKY_GL: 0 }], ['noenvgl', { __CSKY_GL: 0, __COLP_GL: 0 }]];
  for (const [n, o] of sets) { await T.M(o => { window.__CSKY_GL = undefined; window.__COLP_GL = undefined; Object.assign(window, o); const D = window.__pp.arc.game._dbg; window.__pp.arc.game._dbg.g.hitStop = 0; }, o); await T.frames(6); await T.shot('v481-CE', `ab-${tag}-${n}`); console.log(n); }
  console.log('errors', JSON.stringify(T.errors.slice(0, 4))); await T.browser.close(); })();
