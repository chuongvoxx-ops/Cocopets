// (AF-pop, W3) Ancient Forest: do the packs of the slice (districts 01, 05, 04) stand on the baked ground? Node only.
//   node tests/_forest-pop-ground.js      (behind the stand-in engine of tests/_forest-pop-lib.js, on the real 30c and 30d)
// Every pack is visited: all its home slots get a body, each body stands on walked ground at its pack's own height, its patrol
// corners are distinct and reachable from the pack centre, its habit's places exist, and after a minute of grazing nobody has
// left the territory, sunk into a wall or stands on another floor.
const { world } = require('./_forest-pop-lib');
let n = 0, bad = 0; const ok = (c, m) => { n++; if (!c) { bad++; console.log('FAIL', m); } return !!c; };
const hyp = Math.hypot, V = !!process.env.V;
const E = world({ levels: [30] }), T = E.L.AF_POP.T(), sp = E.D.species.map(s => s.name), sum = {};
/* is b reachable from a on foot by the walk rule (a breadth-first walk over tiles, steps of a metre at most) */
function reach(H, x, y) { const W = E.W, key = (a, b) => a + ',' + b, q = [[Math.floor(H.x), Math.floor(H.y)]], seen = new Set([key(...q[0])]), gx = Math.floor(x), gy = Math.floor(y);
  while (q.length) { const [a, b] = q.shift(); if (a === gx && b === gy) return true; const h = W.h(a + 0.5, b + 0.5, 0); for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const c = a + dx, d = b + dy, k = key(c, d); if (seen.has(k) || hyp(c + 0.5 - H.x, d + 0.5 - H.y) > 20) continue; const h2 = W.h(c + 0.5, d + 0.5, 0); if (h2 == null || Math.abs(h2 - h) > 1) continue; seen.add(k); q.push([c, d]); } }
  return false; }
/* a great beast's arrival sends a district's packs away for a while (by design): the visit waits until they are home, and is made again if one came meanwhile */
const home = H => { const c = E.pop.core; for (let i = 0; i < 90 && c.pst(H.ix) !== 0; i++) { E.me.ride = {}; E.run(10); E.me.ride = null; } return c.pst(H.ix) === 0; }; let waits = 0;
for (const H of T.habs.filter(h => [1, 5, 4].includes(h.d))) {
  const h0 = E.W.h(H.x, H.y, 0), name = `${H.key} ${sp[H.sp]}`;
  ok(h0 != null && Math.abs(h0 - H.z) <= 0.5 && E.W.canStand(H.x, H.y, 0, 0.45), `${name}: the pack centre is walked ground at ${H.z} m (${h0})`);
  /* visit from far enough not to rouse anybody */
  let vx = H.x, vy = H.y; for (const [dx, dy] of [[0, 12], [0, -12], [9, 0], [-9, 0], [7, 9], [-7, -9]]) if (E.W.canStand(H.x + dx, H.y + dy, 0, 0.35)) { vx = H.x + dx; vy = H.y + dy; break; }
  ok(home(H), `${name}: at home, or back home after a great beast's visit`); E.goto(vx, vy, H.z); E.run(1.2); let ms = E.pop.bodies().filter(m => m.af.hab === H.ix);
  ok(ms.length === H.n, `${name}: all ${H.n} home slots have a body (${ms.length})`);
  const off = ms.filter(m => { const hh = E.W.h(m.x, m.y, m.fl | 0); return hh == null || Math.abs(hh - H.z) > ((m.fl | 0) ? 3.5 : 2.5); });   /* (AF01-X2 goes up its ramp: a deck three metres above the pack's place) */
  ok(!off.length, `${name}: everyone stands on the ground sheet within 2.5 m of the pack's height (${off.map(m => m.af.n + '@' + m.x.toFixed(1) + ',' + m.y.toFixed(1)).join(' ')})`);
  const tri = E.pop._dbg.tri(H), per = [0, 1, 2].map(i => hyp(tri[i][0] - tri[(i + 1) % 3][0], tri[i][1] - tri[(i + 1) % 3][1]));
  ok(Math.min(...per) > 1, `${name}: a real patrol triangle (sides ${per.map(v => v.toFixed(1)).join(', ')})`); ok(tri.every(p => reach(H, p[0], p[1])), `${name}: its corners can be walked to`);
  const P = E.pop._dbg.packs.get(H.ix), s = sum[H.d] = sum[H.d] || { packs: 0, slots: 0, water: 0, beds: 0, far: 0 }; s.packs++; s.slots += H.n; if (P.water) s.water++; if (P.beds && P.beds.length) s.beds++;
  if (P.water) ok(reach(H, P.water[0], P.water[1]), `${name}: its water's edge can be walked to`);
  if (H.sp === 3) ok(P.beds && P.beds.length > 0, `${name}: it has a mushroom bed to forage`);
  for (const b of P.beds || []) ok(reach(H, b[0], b[1]), `${name}: a mushroom bed can be walked to`);
  E.me.ride = {}; E.run(60); E.me.ride = null; for (let i = 0; i < 4 && E.pop.core.pst(H.ix) !== 0; i++) { waits++; home(H); E.goto(vx, vy, H.z); E.run(1.2); E.me.ride = {}; E.run(60); E.me.ride = null; } ms = E.pop.bodies().filter(m => m.af.hab === H.ix);
  const far = ms.map(m => hyp(m.x - H.x, m.y - H.y)); s.far = Math.max(s.far, ...far);
  ok(ms.length === H.n && ms.every(m => !m.aggro) && Math.max(...far) < 17, `${name}: after a minute all ${H.n} are still in their territory (the furthest ${Math.max(...far).toFixed(1)} tiles)`);
  const bd = ms.filter(m => { const fl = m.fl | 0, h = E.W.h(m.x, m.y, fl); return h == null || Math.abs(h - H.z) > 4 || (m.mv === 0 && !E.W.canStand(m.x, m.y, fl, m.r * 0.6)); }); ok(!bd.length, `${name}: nobody in a wall, over water or on another floor`);
  if (V) console.log(name, 'z', H.z, 'water', P.water && P.water.map(v => v.toFixed(1)), 'beds', P.beds && P.beds.length, 'far', Math.max(...far).toFixed(1), 'seam', hyp(H.ox - H.x, H.oy - H.y).toFixed(1));
}
for (const d of [1, 5, 4]) console.log(`  district 0${d}: ${sum[d].packs} packs, ${sum[d].slots} slots; ${sum[d].water} at water, ${sum[d].beds} by mushroom beds; the furthest wanderer ${sum[d].far.toFixed(1)} tiles from its pack centre`);
console.log(`  visits made again because a great beast came: ${waits}`); console.log(bad ? `${bad} of ${n} FAILED` : `forest pop ground: ${n} checks passed`); process.exit(bad ? 1 : 0);
