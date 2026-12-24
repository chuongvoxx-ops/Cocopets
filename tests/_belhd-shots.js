// Pictures of the Drowned Belfry's eight stages at a phone's size, for before / after comparison (the HD rework).
//   HTML=test.html OUT=dir node tests/_belhd-shots.js [stage ...]
// Per stage: the start, the two richest rooms (most props and kinds), the exit door, a ride's pad if the stage has one, the boss awake, the brood in a ring round the pet
const { open } = require('./_bw-lib'); const fs = require('fs'), path = require('path');
const OUT = process.env.OUT || '/tmp/belhd'; fs.mkdirSync(OUT, { recursive: true }); const want = process.argv.slice(2).map(Number);
(async () => {
  const T = await open({ lvl: 30, dpr: +process.env.DPR || 2, init: () => { window.__AF_GL = 1; } }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000);
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  const calm = () => D(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.boss) { m.aggro = false; if (Math.hypot(m.x - D.me.x, m.y - D.me.y) < 14) { m.x0h = m.x; m.y0h = m.y; m.x = -40; m.y = -40; } } if (D.banners) D.banners.length = 0; });
  const to = (x, y) => D(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x; D.me.y = y; D.me.vx = D.me.vy = 0; }, [x, y]);
  for (const s of want.length ? want : [0, 1, 2, 3, 4, 5, 6, 7]) { const t0 = Date.now(); await start(s); await calm(); await runG(1.2); await calm(); await runG(0.2); await shot(s + '-0-start');
    const info = await D(() => { const D = window.__pp.arc.game._dbg, M = D.M, L = D.propList.filter(p => !p.broken), FV = M.G[Math.floor(D.me.y) * M.MW + Math.floor(D.me.x)], fl = (x, y) => M.G[Math.floor(y) * M.MW + Math.floor(x)] === FV && !(D.blocked && D.blocked(x, y, 0.35, 0)), rooms = []; for (const p of L) { const ks = new Set(), n = L.filter(q => Math.abs(q.x - p.x) < 4.5 && q.y - p.y > -4 && q.y - p.y < 6 && ks.add(q.kind)).length + ks.size * 2; rooms.push({ n, x: p.x, y: p.y }); } rooms.sort((a, b) => b.n - a.n); const pick = []; for (const r of rooms) { if (pick.some(q => Math.hypot(q[0] - r.x, q[1] - r.y) < 16)) continue; let b = null, bd = 99; for (let dy = -4; dy <= 4; dy += 0.5) for (let dx = -4; dx <= 4; dx += 0.5) if (fl(r.x + dx, r.y + 2 + dy) && Math.hypot(dx, dy) < bd) { bd = Math.hypot(dx, dy); b = [r.x + dx, r.y + 2 + dy]; } if (b) pick.push(b); if (pick.length > 2) break; }
      const e = D.RIFT.exit || (D.RIFT.self && D.RIFT.self.exitPos), R = window.CATH_ISLES || null; const b = D.mons.find(m => m.boss && !m.dead); return { pick, exit: e ? [e.x, e.y] : null, boss: b ? { x: b.x, y: b.y, n: b.name } : null, kinds: [...new Set(L.map(p => p.kind))], mons: [...new Set(D.mons.map(m => m.type))], objs: [...new Set(D.RIFT.objs.map(o => o.kind))], links: (D.F.links || D.F.rides || []).length }; });
    console.log(s, JSON.stringify(info));
    let i = 1; for (const p of info.pick) { await to(p[0], p[1]); await calm(); await runG(1.0); await calm(); await runG(0.15); await shot(`${s}-${i++}-room`); }
    if (info.exit) { await to(info.exit[0], info.exit[1] + 3.2); await calm(); await runG(1.0); await calm(); await runG(0.15); await shot(s + '-7-exit'); }
    if (info.boss) { await to(info.boss.x, info.boss.y + 3.6); await runG(6); await shot(s + '-8-boss'); await runG(4); await shot(s + '-9-boss'); }
    console.log('stage', s, ((Date.now() - t0) / 1000).toFixed(0), 's'); }
  console.log('kit', JSON.stringify(await D(() => { const H = window.HD, A = window.AF_ART || null; return { on: H && H.on('belfry'), light: H && H.ctx() && H.ctx().light, mem: H && H.mem() }; }))); console.log('errors', errors.slice(0, 4)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
