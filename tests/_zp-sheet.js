// v486 ZP (test only): in play, for each of the dungeon's sculptures one look idle, struck and breaking (cropped shots), and one
// shot of the busiest room. HTML=<build> GL=1 OUT=<dir> node tests/_zp-sheet.js light|dark|storm  (writes <dir>/<dungeon>-<kind>-<idle|hit|break>.png, <dungeon>-room.png)
const { open } = require('/home/claude/work/yc/enter.js');
(async () => {
  const html = process.env.HTML, out = process.env.OUT || '/tmp', w = process.argv[2] || 'light';
  const T = await open({ html, gl: true, dpr: +process.env.DPR || 1 });
  await T.stage(w); await T.run(1.5);
  for (let i = 0; i < 40; i++) { const left = await T.M(() => { const L = window.CATH_SCULPT.live; return L ? L.queue.length : 0; }); if (!left) break; await T.run(1, 30); }
  const calm = () => T.M(() => { const D = window.__pp.arc.game._dbg; for (const m of D.mons) if (!m.dead) { m.x = 3; m.y = 3; m.act = 'sleep'; m.vx = 0; m.vy = 0; } });
  await calm();
  // the busiest room: the sculpture with most others within 6 tiles; the pet south of them
  await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT, mine = D.propList.filter(p => S.DEF[p.kind] && !p.broken); let best = mine[0], bn = -1;
    for (const p of mine) { const n = mine.filter(q => Math.hypot(q.x - p.x, q.y - p.y) < 6).length; if (n > bn) { bn = n; best = p; } }
    const g = mine.filter(q => Math.hypot(q.x - best.x, q.y - best.y) < 6), cx = g.reduce((a, q) => a + q.x, 0) / g.length, cy = g.reduce((a, q) => a + q.y, 0) / g.length, W = D.M.MW;
    for (const [dx, dy] of [[0, 2], [0, 1], [0, 3], [1, 1], [-1, 1], [0, 0], [2, 0], [-2, 0]]) { const x = cx + dx, y = cy + dy, k = Math.floor(y) * W + Math.floor(x); if ([0, 1, 0, 1, 1, 1][D.M.G[k]] && !D.M.props.has(k)) { D.me.x = x; D.me.y = y; break; } } });
  await T.run(1.5); await calm(); await T.run(0.6); await T.shot(out + '/' + w + '-room.png');
  if (process.env.ROOMONLY) { console.log(w, 'room only, page errors:', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close(); return; }
  const kinds = await T.M(() => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT; return [...new Set(D.propList.filter(p => S.DEF[p.kind]).map(p => p.kind))]; });
  for (const kd of kinds) {
    const p = await T.M(kd => { const D = window.__pp.arc.game._dbg, S = window.CATH_SCULPT, W = D.M.MW; const c = D.propList.filter(q => q.kind === kd && !q.broken); c.sort((a, b) => Math.hypot(a.x - D.me.x, a.y - D.me.y) - Math.hypot(b.x - D.me.x, b.y - D.me.y)); const p = c[0]; if (!p) return null;
      for (const [dx, dy] of [[0, 2], [0, 3], [1, 2], [-1, 2], [1, 3], [-1, 3], [0, 1]]) { const x = p.x + dx, y = p.y + dy, k = Math.floor(y) * W + Math.floor(x); if ([0, 1, 0, 1, 1, 1][D.M.G[k]] && !D.M.props.has(k)) { D.me.x = x + 0.6; D.me.y = y; break; } } return { k: p.k }; }, kd);
    if (!p) continue; await T.run(1.2); await calm(); await T.run(0.5);
    const clip = async () => T.M(k => { const D = window.__pp.arc.game._dbg, L = window.CATH_SCULPT.live, p = D.propList.find(q => q.k === k), X = L.X, t = X.Tz(); const cv = [...document.querySelectorAll('canvas')].filter(c => c.offsetParent !== null).sort((a, b) => b.width * b.height - a.width * a.height)[0], r = cv.getBoundingClientRect(), kx = r.width / X.W(), ky = r.height / X.H(); return { x: Math.round(r.left + (X.sx(p.x) - 1.7 * t) * kx), y: Math.round(r.top + (X.sy(p.y) - 3.4 * t) * ky), width: Math.round(3.4 * t * kx), height: Math.round(4.1 * t * ky) }; }, p.k);
    const cl = await clip(); const sh = async n => { await T.M(() => { const q = document.getElementById('arcPanel'); if (q) q.style.display = 'none'; }); await T.page.screenshot({ path: out + '/' + w + '-' + kd + '-' + n + '.png', clip: cl }); };
    await sh('idle');
    await T.M(k => { const D = window.__pp.arc.game._dbg, p = D.propList.find(q => q.k === k); D.RES.hitProp(p, 'light', 1); }, p.k); await T.run(0.07); await sh('hit');
    await T.run(0.6); await T.M(k => { const D = window.__pp.arc.game._dbg, p = D.propList.find(q => q.k === k); D.RES.hitProp(p, 'light', 99); }, p.k); await T.run(0.16); await sh('break');
    await T.run(0.8); }
  console.log(w, 'kinds', kinds.join(','), 'page errors:', JSON.stringify(T.errors.slice(0, 5))); await T.browser.close();
})();
