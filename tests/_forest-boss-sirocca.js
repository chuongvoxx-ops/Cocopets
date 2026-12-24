// (AF-boss) Ancient Forest: 06 Sirocca on the REAL baked ground of every arena she may stand in, in node. usage: node tests/_forest-boss-sirocca.js
//   dives    Shear run and Scissor sky from all over the ten arenas (her seven, and 01, 04, 05 where she may flee), at pets all round her:
//            no step refused (never into a wall), every frame on standable ground of the cast's floor, she lands on such ground, and the
//            red on the ground ends where she ends
//   counters the spent arm of the Scissor sky, the inside of the Eye wall (a whole disc of pets), the spine's gap, the beak, the outer gaps
//   push     Backdraft at pets beside every edge of those arenas: 2 m on open ground, never over a ledge
//   fight    a pet that stands, one that wanders, one that uses the counters: share of casts that strike; the time to beat her
//   roams    the director's rule: only a species with a file, only where it has been tried
const { load, stage, field } = require('./_forest-boss-lib');
let fails = 0, n = 0; const ok = (c, s) => { n++; if (!c) fails++; console.log((c ? 'ok   ' : 'FAIL ') + s); return !!c; };
const L = load(true, null, true), AF = L.AF, BX = L.AF_BOSS, S = BX.S, hyp = Math.hypot, spec = BX.of('sirocca'), MV = spec.data.moves, R = Math.PI / 180;
let seed = 11; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

/* ---- the counters, on a free plane ---- */
{ const F = field(L, 'sirocca', { d: 7, late: true }), c = F.R.cast(5, F.tgt), M = c.M, w = F.vic('walker', 0, 0), mid = F.vic('middle', 0, 0), arm = F.vic('arm', 0, 0), spd = 4.3; let step = 0, prev = null;
  F.run(M.w + M.a, 1 / 240, () => { if (!c.committed) return; const q = c.side, ta = c.t - M.w; const put = (v, x, y) => { const p = F.at(c, x, y); v.x = p[0]; v.y = p[1]; }; put(mid, c.cx, 0); put(arm, c.cx + 6, 0);
    /* it waits on the second arm, 5 m from the middle, and steps off it towards the first once that one is spent */
    const u = Math.max(0, Math.min(1, (ta - 0.76) / 0.46)), x = c.cx + 3 * u, y = q * (5 - 1.2 * u); put(w, x, y); if (prev) step = Math.max(step, hyp(w.x - prev[0], w.y - prev[1]) * 240); prev = [w.x, w.y]; });
  ok(!F.log.some(h => h.key === 'walker') && step < spd, `Scissor sky: from the second arm into the spent first one: untouched (at most ${step.toFixed(1)} tiles a second; the pet runs ${spd})`);
  ok(F.log.filter(h => h.key === 'middle').length === 3 && F.log.filter(h => h.key === 'arm').length === 1, 'Scissor sky: the middle is struck three times, a pet on one arm once'); }
{ const F = field(L, 'sirocca', { d: 8 }); F.R.cast(4, F.tgt); let k = 0; for (let r = 2.3; r <= 4.3; r += 0.4) for (let a = 0; a < 360; a += 15) { F.vic('in' + k++, r * Math.cos(a * R), r * Math.sin(a * R)); } F.run(MV[4].w + MV[4].a + 0.1, 1 / 240); ok(F.log.length === 0, `Eye wall: ${k} pets all over the inside of the orbit, from her flank to 4.3 m: none struck`); }
{ const F = field(L, 'sirocca', { d: 3 }), c = F.R.cast(1, F.tgt); const vs = [2.5, 4, 6, 7.5].map(d => [d, F.vic('g' + d, 0, 0)]); F.run(MV[1].w + MV[1].a, 1 / 240, () => { for (const [d, v] of vs) { const p = F.at(c, -d, 0); v.x = p[0]; v.y = p[1]; } }); ok(F.log.length === 0, 'Split rudder: the gap at the spine holds a pet from 2.5 to 7.5 m behind her');
  for (const b of [70, 110, 150, 180, -100, -160]) { const G = field(L, 'sirocca', { d: 0 }); G.tgt.x = 4 * S * Math.cos(b * R); G.tgt.y = 4 * S * Math.sin(b * R); G.vic('tgt', 0, 0); const v = G.victims[0]; v.x = G.tgt.x; v.y = G.tgt.y; G.R.cast(1, G.tgt); G.run(MV[1].w + MV[1].a, 1 / 240); ok(G.log.length === 1, `Split rudder: a pet that stands at ${b} degrees is struck once`); } }
{ const F = field(L, 'sirocca', { d: 4 }); F.vic('tgt', 4, 0); F.R.cast(2, F.tgt); F.run(MV[2].w + MV[2].a, 1 / 240); const p = F.fx.filter(q => q[0] === 'push'); ok(p.length === 1 && Math.abs(p[0][3] - 2 * S) < 1e-9 && Math.abs(BX.angd(p[0][2], 0)) < 0.3, 'Backdraft: she turns her back to the pet and shoves it 2 m away from her, once'); }

/* ---- the policy, as the brief words it ---- */
{ const pick = (f, o) => { const F = field(L, 'sirocca', { d: f.d }); Object.assign(F.R, o || {}); return F.R.choose(Object.assign({ d: 8, brg: 0, open: false, miss: false, contact: false, far: false, near: true, flanked: false, circling: false, still: false, last: F.R.last, late: false }, f), F.tgt, 100); };
  ok(pick({ open: true, d: 9, far: true }) === 0, 'she starts with 1 Shear run'); ok(pick({ d: 5, brg: 2.4 }, { last: 0 }) === 1, '2 Split rudder at its landing'); ok(pick({ d: 3, contact: true }, { last: 1 }) === 2, '3 Backdraft when pursued');
  ok(pick({ d: 11, far: true, near: false }, { last: 1 }) === 3, '4 Kite line against a distant pet'); ok(pick({ d: 11, far: true, near: false }, { last: 3 }) === 4, 'then 5 Eye wall');
  ok(pick({ open: true, late: true, d: 8 }, { opens: 0 }) === 5 && pick({ open: true, late: true, d: 8 }, { opens: 1 }) === 0, 'below 60%: every second opening dive is 6 Scissor sky'); }

/* ---- the real arenas ---- */
const T = stage({ L, level: 12 }), W = T.made.world, B = T.B, me = T.me, X = T.X; X.push = (a, d) => { me.shoved = d; for (let i = 0; i < 15; i++) { const z = W.zOf(me); W.engine.move(me, Math.cos(a) * d / 15, Math.sin(a) * d / 15, 0); me.lip = Math.max(me.lip || 0, z - W.zOf(me)); } };      // (as the engine does: a quarter of a second of small steps)
const mine = () => T.hurts.filter(h => h.by === 'S');      // (the director's own beasts roam the same ground)
const slow = []; for (const d of (spec.roam || []).concat([1, 4, 5])) { const M = AF.pad(d, 'M'), AR = AF.district(d).arenaR; W.place(me, M.x, M.y, M.z); const f0 = me.fl | 0;
  B.spawn({ id: 'S', sp: 5, free: true, hold: true, hp: 1e9, hpMax: 1e9 }, { x: M.x, y: M.y, z: M.z }); const b = B.info('S'), m = b.m; b.home = { x: M.x, y: M.y, d }; b.late = true; b.free = true; let casts = 0, stops = 0, off = 0, landed = 0, ledge = 0; const len = [], arms = []; let outRed = 0;
  for (let k = 0; k < 36; k++) { let x, y, g2 = 0; do { const a = rnd() * 6.2832, r = Math.sqrt(rnd()) * (AR + 1); x = M.x + Math.cos(a) * r; y = M.y + Math.sin(a) * r; } while (!W.canStand(x, y, f0, spec.r) && g2++ < 400);      // (where she can be: she moves with all her width)
    let px, py; g2 = 0; do { const a = rnd() * 6.2832, r = 1.5 + rnd() * 5; px = x + Math.cos(a) * r; py = y + Math.sin(a) * r; } while (!W.canStand(px, py, f0, 0.36) && g2++ < 200);
    for (const ix of [0, 5]) { W.place(m, x, y, W.h(x, y, f0)); W.place(me, px, py, W.h(px, py, f0)); m.a = Math.atan2(py - y, px - x) + (rnd() - 0.5); b.R.c = null; b.R.stun = 0; T.step(1 / 60); if (!B.cast('S', ix, me)) continue; const c = b.R.c; casts++; const fl = m.fl | 0; let z0 = null;
      while (b.R.c === c && c.ph < 2) { const t0 = process.hrtime.bigint(); T.step(1 / 60); slow.push(Number(process.hrtime.bigint() - t0) / 1e6); if (c.ph === 1) { if (z0 == null) { z0 = W.zOf(m); if (ix === 0) len.push(c.len + 2); else arms.push(c.subs[0].sw.len / S, c.subs[1].sw.len / S); } if (!W.canStand(m.x, m.y, fl, 0.36) || (m.fl | 0) !== fl) off++; if (Math.abs(W.zOf(m) - z0) > 3.01) ledge++;
          if (!c.subs.slice(0, 2).some(s => BX.inShape(s.sw, m.x, m.y, 0.1)) && !(ix === 5 && (c.t - c.M.w > 0.7 || c.t - c.M.w < 0.22))) outRed++; } }
      if (c.stop) stops++; if (W.canStand(m.x, m.y, fl, m.r - 0.1) && (m.fl | 0) === fl && (ix === 0 || hyp(m.x - c.subs[2].sw.x, m.y - c.subs[2].sw.y) < 0.2)) landed++; } }
  len.sort((p, q) => p - q); arms.sort((p, q) => p - q); const med = v => v[v.length >> 1];
  ok(casts >= 60 && stops === 0 && off === 0 && ledge === 0 && landed === casts && outRed === 0, `arena ${d}: ${casts} dives: ${stops} steps refused, ${off} frames off standable ground, ${landed} landed on it and where the red says; lanes ${len[0].toFixed(1)} to ${len[len.length - 1].toFixed(1)} m (middle ${med(len).toFixed(1)}), arms' middle ${med(arms).toFixed(1)} m`);
  /* the shove, at everybody who stands with an edge behind it */
  let at = 0, fell = 0, full = 0; for (let k = 0; k < 220; k++) { const a = rnd() * 6.2832, r = AR * (0.3 + 0.9 * rnd()), x = M.x + Math.cos(a) * r, y = M.y + Math.sin(a) * r; if (!W.canStand(x, y, f0, 0.36)) continue; const dir = rnd() * 6.2832; W.place(me, x, y, W.h(x, y, f0)); const z = W.zOf(me); at++; me.shoved = me.lip = 0;
    W.place(m, x - Math.cos(dir) * 2, y - Math.sin(dir) * 2, z); m.a = dir + Math.PI; b.R.c = null; const n0 = mine().length; if (!B.cast('S', 2, me)) continue; const c = b.R.c; m.a = dir + Math.PI; T.step(c.M.w + 0.4); if (mine().length === n0) { at--; b.R.retire(); continue; } if (me.lip > 1.01) fell++; if (me.shoved > 2 * S - 0.01) full++; b.R.retire(); }
  ok(at > 20 && fell === 0, `arena ${d}: Backdraft struck ${at} pets all over it, ${full} shoved the whole 2 m, ${fell} over an edge`);
  B.despawn('S'); T.step(0.05); }
slow.sort((p, q) => p - q); console.log(`     a step of a dive with its measuring: middle ${slow[slow.length >> 1].toFixed(2)} ms, 99 in 100 under ${slow[Math.floor(slow.length * 0.99)].toFixed(2)} ms on this busy machine`);

/* ---- the fight ---- */
{ const d = 10, M = AF.pad(d, 'M'), ref = BX.ref(BX.level(12)), out = {};
  const fight = (style, secs, hurtHer) => { W.place(me, M.x + 5, M.y, M.z); const st = BX.stats(BX.level(12)); B.spawn({ id: 'S', sp: 5, free: true, hp: st.hp, hpMax: st.hp }, { x: M.x, y: M.y, z: M.z }); const b = B.info('S'), m = b.m; b.home = { x: M.x, y: M.y, d }; m.a = 0; const per = [0, 0, 0, 0, 0, 0], hit = [0, 0, 0, 0, 0, 0], dmg0 = mine().length; let cur = null, n1 = 0, k0 = 0, t = 0, wa = 0, wt = 0, done = 0, inv = 0;
    const f0 = me.fl | 0, V = 4.3, go = (x, y, v) => { const dx = x - me.x, dy = y - me.y, l = hyp(dx, dy); if (l < 0.05) return; const s = Math.min(l, v / 60); W.engine.move(me, dx / l * s, dy / l * s, 0); }; if (hurtHer) b.late = null; else b.late = false;
    while (t < secs && !m.dead) { t += 1 / 60; const c = b.R.c; if (c !== cur) { cur = c; n1 = mine().length; if (c) { per[c.ix]++; c.cnt = false; } } if (!hurtHer && t > secs / 2) b.late = true;
      if (style === 'random') { if (t > wt) { wa = rnd() * 6.2832; wt = t + 0.4 + rnd() * 0.8; } const x = me.x + Math.cos(wa), y = me.y + Math.sin(wa); if (hyp(x - m.x, y - m.y) < 8 && hyp(x - M.x, y - M.y) < 9) go(x, y, V); else go(M.x, M.y, V); }
      else if (style === 'counter') { let gx, gy, v = V; const Q = c && c.ph < 2 ? c.subs.filter(s => c.t - c.M.w < s.t1) : [], bad = (x, y, pad) => Q.some(s => BX.inAny(s.sw, x, y, 0.3 + pad));
          if (Q.length && bad(me.x, me.y, 0.12)) { let best = 1e9; for (let i = 0; i < 24; i++) for (let r = 0.4; r <= 6; r += 0.4) { const a = i / 24 * 6.2832, x = me.x + Math.cos(a) * r, y = me.y + Math.sin(a) * r; if (r < best && !bad(x, y, 0.15) && W.canStand(x, y, f0, 0.36)) { best = r; gx = x; gy = y; } } /* a Dodge, if it must hurry: 2.4 tiles in 0.3 s, safe while it lasts */ if (gx != null && c.ph === 1 && t > inv + 1.6) inv = t; if (t < inv + 0.3) v = 8; } else if (hyp(m.x - me.x, m.y - me.y) > m.r + 1.1) { const x = m.x, y = m.y, l = hyp(x - me.x, y - me.y), nx = me.x + (x - me.x) / l * 0.3, ny = me.y + (y - me.y) / l * 0.3; if (!bad(nx, ny, 0.1)) { gx = x; gy = y; } }
          if (gx != null) go(gx, gy, v); }
      me.air = false; k0 = T.hurts.length; if (hurtHer && hyp(m.x - me.x, m.y - me.y) < m.r + 1.5) { X.hitMon(m, BX.C.DPS_K * (8 + 1.6 * 12) / 60, {}); }
      T.step(1 / 60); if (style === 'counter' && t < inv + 0.3) T.hurts.length = k0; if (b.R.c && mine().length > n1 && !b.R.c.cnt && b.R.c === cur) { hit[cur.ix]++; cur.cnt = true; } }
    done = t; const N = per.reduce((a, q) => a + q, 0), H = hit.reduce((a, q) => a + q, 0), dm = mine().slice(dmg0).reduce((a, q) => a + q.d, 0); if (!m.dead) B.despawn('S'); T.step(0.1); return { per, hit, share: H / N, dps: dm / t / ref.hp * 100, N, t: done, dead: m.dead }; };
  for (const s of ['still', 'random', 'counter']) { const r = (out[s] = fight(s, 240, false)); console.log(`     ${s.padEnd(8)} casts by move ${r.per.join(' ')}, that struck ${r.hit.join(' ')}: ${(r.share * 100).toFixed(0)}%, ${r.dps.toFixed(1)}% of a level-14 pet's health a second`); }
  ok(out.still.share > 0.7, `a pet that stands still is struck by ${(out.still.share * 100).toFixed(0)}% of her casts`); ok(out.counter.share < 0.12 && out.counter.share < out.random.share, `one that wanders by ${(out.random.share * 100).toFixed(0)}%, one that walks out of the red by ${(out.counter.share * 100).toFixed(0)}%`);
  ok(out.still.per.every(q => q > 0), 'all six moves are cast in a fight');
  const k = fight('counter', 400, true); ok(k.dead && k.t > 60 && k.t < 200, `beaten in ${k.t.toFixed(0)} s by a pet of the reference damage that strikes only from beside her and leaves every red area`);
}

/* ---- where the director lets her go ---- */
{ const D = L.AF_DATA, r = spec.roam; ok(r && D.bosses[5].homes.every(d => r.includes(d)), 'all seven of her home districts are open to her: ' + r.join(' ')); }
console.log(`${n - fails}/${n} checks passed`); process.exit(fails ? 1 : 0);
