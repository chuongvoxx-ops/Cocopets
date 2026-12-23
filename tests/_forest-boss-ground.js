// (AF-boss) Ancient Forest: the mini-bosses on the REAL baked ground, in node. usage: node tests/_forest-boss-ground.js
// The world module (30c, 30d), the hunt director (30h) and the bosses (30g*) together; the engine around them is the stand-in of
// tests/_forest-boss-lib.js, moveEnt is the world's own. What it answers: do the arenas of the slice (01, 05, 04) hold the moves,
// the stations and the safe lane; and does the reproducible hunt run 01 -> 05 -> 04 with a pet that walks after it on the real paths.
const { load, stage } = require('./_forest-boss-lib');
let fails = 0, n = 0; const ok = (c, s) => { n++; if (!c) fails++; if (!c || process.env.V) console.log((c ? 'ok   ' : 'FAIL ') + s); return !!c; };
const L = load(true, null, true), AF = L.AF, B0 = L.AF_BOSS, hyp = Math.hypot, S = B0.S;
const T = stage({ L, level: 12 }), W = T.made.world, H = T.H, B = T.B, me = T.me; ok(!!W && !!W.T, 'the world module is the real one');
const put = (x, y) => { W.place(me, x, y, null); };
/* ---- the arenas ---- */
for (const d of [1, 5, 4]) { const M = AF.pad(d, 'M'), R = AF.district(d).arenaR; let tot = 0, good = 0; const hs = [];
  for (let y = -R; y <= R; y += 0.5) for (let x = -R; x <= R; x += 0.5) if (hyp(x, y) <= R - 0.5) { tot++; const h = W.h(M.x + x, M.y + y, 0); if (h != null && W.canStand(M.x + x, M.y + y, 0, 0.36)) { good++; hs.push(h); } }
  hs.sort((a, b) => a - b); ok(good / tot > 0.9 && hs[Math.floor(hs.length * 0.98)] - hs[Math.floor(hs.length * 0.02)] <= 3, `arena ${d}: ${(good / tot * 100).toFixed(0)}% of its floor can be stood on, heights ${hs[0]}-${hs[hs.length - 1]} m`); }
/* ---- how far each boss can rush on them, all round ---- */
for (const d of [1, 5, 4]) for (const [sp, r] of [[0, B0.DEFS.thornwake.r], [6, B0.DEFS.nacrecoil.r]]) { const M = AF.pad(d, 'M'); let min = 99; for (let i = 0; i < 24; i++) { const a = i / 24 * 6.2832, e = { x: 0, y: 0, r, mv: 0 }; W.place(e, M.x, M.y, M.z); let run = 0; while (run < 9 && !W.engine.move(e, Math.cos(a) * 0.1, Math.sin(a) * 0.1, 0)) run += 0.1; min = Math.min(min, run); }
  ok(min >= 7, `arena ${d}: a body of radius ${r} (${L.AF_DATA.bosses[sp].name}) walks at least ${min.toFixed(1)} tiles from the centre in every direction`); }
/* ---- the hunt, the pet walking after it on the graph's own lines ---- */
const ids = H.force({ seed: 11, place: [{ sp: 'thornwake', d: 1 }, { sp: 'nacrecoil', d: 5 }, { sp: 'orivane', d: 11 }] }).ids, [tw, nc] = ids;
{ const M = AF.pad(1, 'M'); put(M.x - 5, M.y + 3); T.step(6); const m = B.body(tw); ok(m && m.aggro && T.ev('af:boss:cast').length > 0, 'at 01 M Thornwake sees the pet over the real ground and opens');
  let worst = 0; T.step(25, () => { worst = Math.max(worst, hyp(m.x - M.x, m.y - M.y)); if (hyp(me.x - m.x, me.y - m.y) > 9) put(M.x + Math.cos(T.g.t) * 5, M.y + Math.sin(T.g.t) * 5); });
  ok(worst > 3 && worst < 14.5 && W.canStand(m.x, m.y, m.fl | 0, 0.3), `in 25 s of its fight it kept to ground it can stand on, at most ${worst.toFixed(1)} tiles from the arena's centre (${T.ev('af:boss:cast').map(e => e.name).join(', ')})`);
  H.force({ clash: true, exit: 4 }); T.X.hitMon(m, m.hp - Math.floor(0.64 * m.maxhp), {}); T.step(0.05); const A = H.actor(tw), rt = A.route || []; ok(A.state === 'fleeing' && rt.includes('AF01:D') && rt.includes('AF05:H'), 'at 64% it flees: ' + rt.join(' '));
  const nodes = rt.map(k => AF.graph().nodes.find(q => q.key === k)), pts = []; for (let i = 1; i < nodes.length; i++) { const u = nodes[i - 1].ix, v = nodes[i].ix; let e = null; for (const q of AF.graph().adj[u]) if ((q.a === u ? q.b : q.a) === v && (q.kind === 'walk' || q.kind === 'passage') && (!e || q.len < e.len)) e = q; const ln = W.line(e.ref); for (const p of (e.a !== u ? ln.slice().reverse() : ln)) pts.push(p); }
  T.step(1.6); let i = 0, blocked = 0, gap = 0, off = 0, bad = 0, t0 = T.g.t, lost = 0, onRoute = false; const bodyOn = q => W.h(q.x, q.y, q.fl | 0) != null;
  while (!T.ev('af:hunt:clash:start').length && T.g.t - t0 < 200) { while (i < pts.length - 1 && hyp(pts[i][0] - me.x, pts[i][1] - me.y) < 0.6) i++; const dx = pts[i][0] - me.x, dy = pts[i][1] - me.y, dd = hyp(dx, dy) || 1, v = 4.3 / 60; const x0 = me.x, y0 = me.y; W.engine.move(me, dx / dd * v, dy / dd * v, 0); if (hyp(me.x - x0, me.y - y0) < v * 0.3) blocked++; T.step(1 / 60);
    const q = B.body(tw); if (!q) { lost++; continue; } gap = Math.max(gap, hyp(q.x - me.x, q.y - me.y)); const p = H.pos(tw), o = hyp(q.x - p.x, q.y - p.y); if (o < 0.2) onRoute = true; if (onRoute) off = Math.max(off, o); if (!bodyOn(q)) bad++; }
  const cs = T.ev('af:hunt:clash:start')[0]; ok(cs && cs.d === 5, `it reaches 05 M and meets Nacrecoil after ${(T.g.t - t0).toFixed(0)} s`); ok(blocked < 30 && lost === 0, `the pet followed on foot all the way (${blocked} blocked steps, at most ${gap.toFixed(0)} tiles behind; the body never lost)`);
  ok(off < 0.8 && bad === 0, `the body ran on real ground, at most ${off.toFixed(2)} tiles off the director's line (${bad} frames over nothing)`); }
{ const la = B.safeLane(), M = AF.pad(5, 'M'); let stand = 0, k = 0; for (let r = la.r0; r <= 10; r += 0.5) { k++; if (W.canStand(la.x + Math.cos(la.a) * r, la.y + Math.sin(la.a) * r, 0, 0.36)) stand++; } ok(stand / k > 0.85, `05's safe lane is real ground: ${stand} of ${k} places can be stood on`);
  put(la.x + Math.cos(la.a) * 6, la.y + Math.sin(la.a) * 6); T.step(1.3); const bt = B.info(tw), bn = B.info(nc); ok(bt && bn, 'both bodies in the arena');
  const d1 = hyp(bt.m.x - bt.clash.sx, bt.m.y - bt.clash.sy), d2 = hyp(bn.m.x - bn.clash.sx, bn.m.y - bn.clash.sy); ok(d1 < 0.5 && d2 < 0.5, `they reach their stations on the real ground (${d1.toFixed(2)}, ${d2.toFixed(2)} tiles off)`);
  const h0 = T.hurts.length; T.step(1.5); B.stagger(nc, 0.6, { by: 'player' }); let g2 = 0; while (H.clash() && g2++ < 200) T.step(0.1); const xs = T.ev('af:hunt:clash:exchange'), ce = T.ev('af:hunt:clash:end')[0];
  ok(xs.length >= 4 && xs.filter(e => e.live).length >= xs.length - 1 && xs.some(e => e.landed), `the contest on the real ground: ${xs.map(e => e.moveId + (e.landed ? ' hit' : ' miss') + (e.live ? '' : ' (not live)')).join(', ')}`); ok(T.hurts.length === h0, 'nothing struck the pet in the lane'); ok(!!ce, `winner ${ce && (ce.winner === tw ? 'Thornwake' : 'Nacrecoil')} (${ce && ce.how} ${ce && ce.score.join(':')})`);
  const los = ce.loser, A = H.actor(los); ok(A && A.to === 4 && (A.route || []).includes('AF05:A') && A.route.includes('AF04:F'), `the loser leaves by 05 A for 04 F: ${(A.route || []).join(' ')}`);
  let bad = 0, t0 = T.g.t; while (H.actor(los) && H.actor(los).route && T.g.t - t0 < 200) { const q = B.body(los); if (q) { put(H.pos(los).x + 3, H.pos(los).y); if (W.h(q.x, q.y, q.fl | 0) == null) bad++; } T.step(0.1); } ok(H.actor(los).at === 4 && bad === 0, `and arrives at 04 M over real ground (${bad} moments over nothing), ${(T.g.t - t0).toFixed(0)} s on the road`); }
console.log(`${n - fails}/${n} checks passed`); process.exit(fails ? 1 : 0);
