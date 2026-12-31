// Rift 7's floor machines, the light that writes and the shelves that fall (403b) in the game: one of each put round the pet, the shelf struck.
//   HTML=test.html OUT=dir DPR=1.5 node tests/_libhd-traps.js <one stage: 1 4 7>       (_libhd-mons.js plays the same part after the brood: one run for both; TRAPS=0 leaves it out)
const fs = require('fs'), path = require('path');
async function part({ page, runG, OUT, s }) {
  const D = (f, a) => page.evaluate(f, a), shot = async n => { await D(() => { const D = window.__pp.arc.game._dbg; if (D.banners) D.banners.length = 0; }); await runG(0.02); await page.screenshot({ path: path.join(OUT, n + '.png') }); console.log('shot', n); };
  await runG(0.2); console.log(JSON.stringify(await D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X, me = D.me, M = X.M; for (const m of D.mons) if (!m.boss && m.type !== 'tottershelf' && Math.hypot(m.x - me.x, m.y - me.y) < 14) { m.x = -40; m.y = -40; }
    const tr = D.traps || [], hz = D.hazards || []; return { traps: tr.length, hz: hz.length, dbg: Object.keys(D).filter(k => /trap|haz|walk/i.test(k)), Mt: (M.traps || []).map(t => t.kind), Mh: (M.hazards || []).map(t => t.kind), t: window.LIB_TRAPS_HD.stats }; })));
  await D(() => { const D = window.__pp.arc.game._dbg, X = window.HD.ctx().X, me = D.me, m = X.spawnMon('tottershelf', me.x + 1.6, me.y - 1.4, { pack: 9900, rift: true }); m.aggro = false; window.__S = m; const n = X.spawnMon('tottershelf', me.x - 2.6, me.y + 1.6, { pack: 9900, rift: true }); n.aggro = false; window.__S2 = n; for (const [t, x, y] of [['marginworm', 3.4, -3], ['inkstalker', 3.0, -4], ['falsefolio', 4.0, -4.4]]) { const q = X.spawnMon(t, me.x + x, me.y + y, { pack: 9900 }); q.stun = 9; } });
  await runG(0.5); await shot(s + '-shelf'); await runG(0.7); await shot(s + '-shelf2');
  const line = a => D(a => { const X = window.HD.ctx().X, me = X.me, x = me.x - Math.cos(a) * 4, y = me.y + 0.8 - Math.sin(a) * 4, dr = window.LIB_PROPS.lineTell(x, y, a, 8, 0.6, 1.0); X.warn({ shape: 'line', x, y, a, len: 8, w: 0.6, life: 1, max: 1, drawn: dr }); return !!dr; }, a);
  console.log('beam', await line(0.35)); await runG(0.35); await shot(s + '-beam1'); await runG(0.4); await shot(s + '-beam2'); await runG(0.24); await shot(s + '-beam3');
  await D(() => { const X = window.HD.ctx().X, m = window.__S; X.hitMon(m, 1e9, {}); }); await runG(0.08); await shot(s + '-fall1'); await runG(0.06); await shot(s + '-fall2'); await runG(0.12); await shot(s + '-fall3'); await runG(0.7); await shot(s + '-fall4');
  /* the machines the stage has: go to each kind once */
  const K = await D(() => { const M = window.HD.ctx().X.M, L = [], seen = {}; for (const t of M.traps || []) if (!seen[t.kind]) { seen[t.kind] = 1; L.push([t.kind, (t.x0 != null ? (t.x0 + t.x1) / 2 : t.x), (t.y0 != null ? (t.y0 + t.y1) / 2 : t.y)]); } for (const h of M.hazards || []) if (!h.area && !seen[h.kind]) { seen[h.kind] = 1; L.push([h.kind, h.x, h.y]); } return L; });
  for (const [k, x, y] of K) { await D(([x, y]) => { const D = window.__pp.arc.game._dbg; D.me.x = x + 0.2; D.me.y = y + 2.3; D.me.inv = 1e9; D.cam.x = D.me.x; D.cam.y = D.me.y; for (const m of D.mons) if (!m.boss) { m.aggro = false; if (Math.hypot(m.x - x, m.y - y) < 9) m.x = m.y = -40; } }, [x, y]); await runG(1.2); await shot(s + '-t-' + k); await runG(1.1); await shot(s + '-t-' + k + '2'); }
  console.log(JSON.stringify(await D(() => ({ t: window.LIB_TRAPS_HD.stats, m: window.LIB_MONS.stats(), kit: window.HD.mem() }))).slice(0, 1500)); 
}
module.exports = { part };
if (require.main === module) (async () => {
  const { open } = require('./_bw-lib'), OUT = process.env.OUT || '/tmp/libtraps', s = +(process.argv[2] || 1); fs.mkdirSync(OUT, { recursive: true });
  const T = await open({ lvl: 60, dpr: +process.env.DPR || 1.5, init: `window.__AF_GL = 1; window.__LOAD_CAP = 1500; window.__RIFT = 'library';` }), { page, start, runG, errors } = T; page.setDefaultTimeout(900000); const cons = []; page.on('console', m => { if (m.type() === 'error' && !/ERR_|Failed to load/.test(m.text())) cons.push(m.text().slice(0, 300)); });
  await start(s); await part({ page, runG, OUT, s }); console.log('errors', errors.concat(cons).slice(0, 6)); await T.browser.close();
})().catch(e => { console.error(e); process.exit(2); });
