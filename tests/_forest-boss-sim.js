// (boss2) Ancient Forest: what the tests of a single boss file share. No browser.
//   inside(L, id, ok)   at every moment of every move the area that strikes lies inside the area that is drawn
//   fight(L, id, o)     a boss (its real runner and policy) against a pet of the game's own speed on free ground, for o.secs seconds;
//                       o.pet: 'still' (stands and strikes), 'random' (runs about without looking), 'counter' (leaves what is drawn, on
//                       foot alone, keeping its way while it is as good as another, 0.25 s after it is first shown). -> how many casts and sub-hits it was struck by
const { field } = require('./_forest-boss-lib');
const V = 4.3, PR = 0.3;                                      // the pet: tiles a second, radius
function dice(n) { let s = n * 7919 + 13; return () => { s = (s * 16807) % 2147483647; return s / 2147483647; }; }

function inside(L, id, ok) {
  const B = L.AF_BOSS, S = B.S, spec = B.of(id), r = dice(5), list = s => (Array.isArray(s) ? s : [s]);
  for (let ix = 0; ix < 6; ix++) for (const side of [1, -1]) {
    const mv = spec.moves[ix], d = Math.min(mv.range[1] - 0.5, Math.max(mv.range[0] + 0.5, 7)), F = field(L, id, { d, late: true }); F.tgt.y = side * 0.4;
    const c = F.R.cast(ix, F.tgt), M = c.M; let out = 0, live = 0; F.run(M.w - 0.29, 1 / 120); const sw = c.subs.map(s => list(s.sw));
    F.run(0.29 + M.a, 1 / 120, () => { const ta = c.t - M.w; if (c.ph !== 1) return; c.subs.forEach((s, i) => { if (ta < s.t0 || ta > s.t1) return; const sh = s.s ? s.s((ta - s.t0) / (s.t1 - s.t0)) : s.sw; if (!sh) return;
      for (let k = 0; k < 40; k++) { const p = list(sh)[Math.floor(r() * list(sh).length)], a = r() * 6.2832, q = r() * 17 * S, x = p.x + Math.cos(a) * q, y = p.y + Math.sin(a) * q; if (!B.inAny(sh, x, y, -0.02)) continue; live++; if (!B.inAny(sw[i], x, y, 0.02)) out++; } }); });
    ok(live > 30 && out === 0, `${spec.data.name} ${ix + 1} ${M.name}${side < 0 ? ' (left)' : ''}: at every moment what strikes lies inside what is drawn (${live} points tried, ${out} outside)`);
  }
}

function fight(L, id, o) {
  const B = L.AF_BOSS, S = B.S, r = dice(o.seed || 1), F = field(L, id, { d: 8, dmg: 1 }), spec = F.spec, v = F.vic('tgt', 0, 0), t = F.tgt, casts = new Map(), RIM = 10;
  const dt = 1 / 60; let ux = 0, uy = 0, next = 0, plan = 0, moving = 0, steps = 0, near = 0; F.env.fx = (k, c) => { if (k === 'tell') casts.set(c, { ix: c.ix, hits: 0 }); };
  const hurt0 = F.env.hurt; F.env.hurt = (x, dmg, c, sub) => { casts.get(c).hits++; if (process.env.TRACE) console.log(`    t ${F.t.toFixed(1)} ${c.ix + 1}.${sub.g + 1} at ${(c.t - c.M.w).toFixed(2)}: pet ${c.loc(t.x, t.y).map(q => q.toFixed(1))} aimed ${c.loc(c.tx, c.ty).map(q => q.toFixed(1))} (m, in the cast's frame)`); return hurt0(x, dmg, c, sub); };
  F.env.step = (b, dx, dy) => { const nx = b.x + dx, ny = b.y + dy; if (Math.hypot(nx, ny) > RIM && Math.hypot(nx, ny) > Math.hypot(b.x, b.y)) return true; b.x = nx; b.y = ny; return false; };
  /* what a way would cost: the blows met along it in the next 1.6 s, as far as they can be seen on the ground now */
  const cost = (c, dx, dy) => { let n = 0; const got = new Set(), ta0 = c.t - c.M.w; for (let q = 0.05; q < 1.7; q += 0.05) { const ta = ta0 + q, x = t.x + dx * V * q, y = t.y + dy * V * q; if (Math.hypot(x, y) > RIM) { n += 0.4; break; }
    for (const s of c.subs) { if (got.has(s.g) || c.done.has('tgt:' + s.g) || ta < s.t0 || ta > s.t1) continue; const sh = s.s && !(c.mv.act && c.ph === 0) ? s.s((ta - s.t0) / (s.t1 - s.t0)) : s.sw; if (sh && B.inAny(sh, x, y, PR + 0.12)) { got.add(s.g); n += 1 - q * 0.02; } } } return n; };
  F.run(o.secs || 300, dt, () => { steps++; F.late = F.t > (o.lateAt == null ? 30 : o.lateAt); const c = F.R.c, b = F.b;
    if (o.pet === 'still') { ux = uy = 0; const d = Math.hypot(b.x - t.x, b.y - t.y); if (!c && d > 3.2) { ux = (b.x - t.x) / d; uy = (b.y - t.y) / d; } }
    else if (o.pet === 'random') { if (F.t > next) { next = F.t + 0.4 + r() * 0.9; const a = r() * 6.2832; ux = Math.cos(a); uy = Math.sin(a); } }
    else if (F.t > plan) { plan = F.t + 0.08; const px = ux, py = uy; ux = uy = 0; const seen = c && c.ph < 2 && c.t > 0.25, dd = Math.hypot(b.x - t.x, b.y - t.y) || 1, wx = (b.x - t.x) / dd, wy = (b.y - t.y) / dd, want = dd > 2.6 ? 1 : 0;
      if (!seen) { ux = wx * want; uy = wy * want; } else { let bs = cost(c, 0, 0) + 0.02; for (let k = 0; k < 24; k++) { const a = k * 0.2618, dx = Math.cos(a), dy = Math.sin(a), s = cost(c, dx, dy) + 0.03 - 0.012 * (dx * wx + dy * wy) * want - 0.015 * (dx * px + dy * py); if (s < bs - 1e-6) { bs = s; ux = dx; uy = dy; } } } }
    let nx = t.x + ux * V * dt, ny = t.y + uy * V * dt; const q = Math.hypot(nx, ny); if (q > RIM) { nx *= RIM / q; ny *= RIM / q; next = 0; } if (ux || uy) moving++; t.x = v.x = nx; t.y = v.y = ny; if (Math.hypot(b.x - t.x, b.y - t.y) < 3.4) near++; });
  const by = spec.data.moves.map(m => ({ n: 0, hit: 0, name: m.name })); let power = 0; for (const q of casts.values()) { by[q.ix].n++; if (q.hits) by[q.ix].hit++; } for (const h of F.log) power += h.dmg;
  const n = casts.size, hit = Array.from(casts.values()).filter(q => q.hits).length;
  return { n, hit, share: hit / n, power: power / (o.secs || 300), by, moving: moving / steps, near: near / steps };
}
/* the three pets over several seeds, printed as a table; -> { still, random, counter } */
function table(L, id) { const out = {}; for (const pet of ['still', 'random', 'counter']) { const R = [1, 2, 3, 4, 5, 6].map(seed => fight(L, id, { pet, seed })), n = R.reduce((a, r) => a + r.n, 0), hit = R.reduce((a, r) => a + r.hit, 0), by = R[0].by.map((q, i) => ({ name: q.name, n: R.reduce((a, r) => a + r.by[i].n, 0), hit: R.reduce((a, r) => a + r.by[i].hit, 0) }));
  out[pet] = { share: hit / n, n, hit, by, dps: R.reduce((a, r) => a + r.power, 0) / R.length, near: R.reduce((a, r) => a + r.near, 0) / R.length };
  console.log(`  ${pet.padEnd(7)} struck by ${hit} of ${n} casts (${(100 * hit / n).toFixed(0)}%), ${out[pet].dps.toFixed(3)} reference hits a second, within reach ${(100 * out[pet].near).toFixed(0)}% of the time: ${by.map((q, i) => `${i + 1} ${q.hit}/${q.n}`).join('  ')}`); } return out; }
module.exports = { inside, fight, table, V, PR };
