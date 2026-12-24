// (boss2) Ancient Forest: what the tests of one boss's fight share. No browser: the real ground (30c, 30d), the real bosses (30g*) and the
// stand-in engine of tests/_forest-boss-lib.js; the pet is a circle that runs 4.3 tiles a second on the world's own mover and may hop.
//   duel(L, id, o)   one fight of o.secs seconds in arena o.d (default 5). o.way: 'still' | 'random' | 'counter' (a player who reads the
//                    red areas, o.react seconds late, walks out of them and may hop a low one); o.late: the sixth move allowed
//     -> { casts, hits, share (blows that landed of the blows struck), dmgS (reference hits a second), by: {move: {n, hit}}, edge (moments off good ground) }
const { stage } = require('./_forest-boss-lib'), hyp = Math.hypot;
function rng(s) { let a = s >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function duel(L, id, o) {
  o = Object.assign({ secs: 120, way: 'counter', d: 5, seed: 1, react: 0.25, late: true, keep: 2.6 }, o); const BX = L.AF_BOSS, AF = L.AF, r = rng(o.seed), T = stage({ L, level: 12, enter: false }), W = T.made.world, B = T.B, me = T.me, M = AF.pad(o.d, 'M'), spec = BX.of(id);
  T.X.push = (a, d) => W.engine.move(me, Math.cos(a) * d, Math.sin(a) * d, 0); W.place(me, M.x + 4, M.y, M.z); B.spawn({ id: 'D', sp: spec.sp, free: true, hp: 1e9, hpMax: 1e9 }, { x: M.x - 1, y: M.y, z: M.z }); const b = B.info('D'), m = b.m; b.late = o.late;
  const out = { casts: 0, hits: 0, blows: 0, dmg: 0, by: {}, edge: 0, list: [] }; let last = null, way = 0, wt = 0, seen = -9, airT = 0, goal = null, n0 = 0;
  const V = 4.3 / 60, step = (x, y, k) => { const l = hyp(x, y); if (l > 1e-6) W.engine.move(me, x / l * V * (k || 1), y / l * V * (k || 1), 0); };
  T.step(o.secs, () => { const c = b.R.c, ta = c ? c.t - c.M.w : 0;
    if (c && c !== last) { last = c; seen = T.g.t; out.casts++; out.list.push(c.ix); (out.by[c.ix] = out.by[c.ix] || { n: 0, hit: 0, blows: 0 }).n++; out.by[c.ix].blows += c.ng; out.blows += c.ng; goal = null; }
    while (n0 < T.hurts.length) { const h = T.hurts[n0++]; out.hits++; out.dmg += h.d / b.dmg; if (last) out.by[last.ix].hit++; }
    if (W.h(m.x, m.y, m.fl | 0) == null || !W.canStand(m.x, m.y, m.fl | 0, 0.3)) out.edge++;
    if (me.air && T.g.t > airT) me.air = false;
    if (o.way === 'still') return;
    if (o.way === 'random') { if (T.g.t > wt) { way = r() * 6.2832; wt = T.g.t + 0.4 + r(); } if (hyp(me.x - M.x, me.y - M.y) > 8) way = Math.atan2(M.y - me.y, M.x - me.x); step(Math.cos(way), Math.sin(way)); return; }
    const pend = c && c.subs && c.ph < 2 && T.g.t - seen >= o.react ? c.subs.filter(q => ta <= q.t1 && q.sw && q.t0 - ta < 1.6) : [], low = pend.filter(q => q.ground), hard = pend.filter(q => !q.ground);
    /* the next blow counts for more than the ones after it: out of the first, and out of the later ones if the same place serves */
    const next = hard.length ? Math.min(...hard.map(q => Math.max(q.t0, ta))) : 0, near = hard.filter(q => Math.max(q.t0, ta) - next < 0.12), ins = (L2, x, y, p) => L2.some(q => BX.inAny(ta >= q.t0 && q.s ? q.sw : q.sw, x, y, p));
    if (low.length && !me.air && low.some(q => { const t2 = Math.min(1, Math.max(0, (ta + 0.08 - q.t0) / (q.t1 - q.t0))); return ta + 0.08 >= q.t0 && BX.inAny(q.s ? q.s(t2) : q.sw, me.x, me.y, me.r + 0.25); })) { me.air = true; airT = T.g.t + 0.5; }
    if (ins(near, me.x, me.y, me.r + 0.12) || ins(hard, me.x, me.y, me.r + 0.12)) { let best = null, bs = 1e9; for (let q = 0; q < 24; q++) for (let d = 0.3; d <= 6; d += 0.35) { const x = me.x + Math.cos(q * 0.2618) * d, y = me.y + Math.sin(q * 0.2618) * d; if (ins(near, x, y, me.r + 0.15) || !W.canStand(x, y, 0, 0.32)) continue; const k = d + (ins(hard, x, y, me.r + 0.15) ? 2.2 : 0); if (k < bs) { bs = k; best = [x, y]; } } if (best) { if (bs > 0.2) step(best[0] - me.x, best[1] - me.y); } return; }
    if (o.counter && c && T.g.t - seen >= o.react && o.counter(T, c, b, step)) return;
    const dx = m.x - me.x, dy = m.y - me.y, d = hyp(dx, dy); if (d > o.keep) { const x = me.x + dx / d * 0.4, y = me.y + dy / d * 0.4; if (!ins(hard, x, y, me.r + 0.15)) step(dx, dy); } });
  out.share = out.hits / Math.max(1, out.blows); out.dmgS = out.dmg / o.secs; out.lastB = b; T.close(); return out;
}
const table = (L, id, o) => { const row = {}; for (const way of ['still', 'random', 'counter']) { let h = 0, k = 0, d = 0, e = 0, c = 0; const by = {}; for (const seed of [1, 2, 3, 4]) { const q = duel(L, id, Object.assign({ way, seed, d: [5, 4, 5, 4][seed - 1] }, o)); h += q.hits; k += q.blows; d += q.dmgS / 4; e += q.edge; c += q.casts; for (const i in q.by) { by[i] = by[i] || { n: 0, hit: 0, blows: 0 }; for (const f in q.by[i]) by[i][f] += q.by[i][f]; } } row[way] = { share: h / k, dmgS: d, edge: e, casts: c, by }; } return row; };
module.exports = { duel, table, rng };
