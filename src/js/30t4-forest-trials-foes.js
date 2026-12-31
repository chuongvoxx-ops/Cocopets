/* ---------- AF_FOES: the beasts of the forest's challenges (docs/FOREST-TRIALS.md, "Foes") ----------
   The hundred of a ward, the tumblers, the thirty of a wrong answer, a chest's guards: engine bodies of the forest's own seven kinds (30f2's stats, moves and warnings, 30f3's pictures), but
   nobody's slot: m.af = { kind: 'mon', trial: the pack, role, … }. They are scaled to the party's level as the packs are (30f kOf), pay nothing when they fall (30t3's onKill answers before
   30f's), are never roused by the wild ones' rules and never given back by the pool.
     AF_FOES.pack(X, made, { n: step 1..10, hp, dmg, land: a district }) -> { add(sp, x, y, o) -> body | null, list(), alive(), clear(quiet), on(m) }
     o: { role: 'hunt' (its kind's own moves, at the pet) | 'post' (stands at home; its whole pack comes when the pet is near or one is hit) | 'own' (o.ai(m, dt) moves it), hp, dmg, spd, size: factors, leader, wake: tiles, on(m) }
   What a beast of a challenge can take and give grows with the step: TOUGH. ---------- */
const AF_FOES = (() => {
  const D = AF.D, hyp = Math.hypot, TAU = Math.PI * 2;
  const TOUGH = n => ({ hp: 0.30 + 0.035 * n, dmg: 0.70 + 0.045 * n });
  let ID = 0;
  function pack(X, made, o) {
    o = Object.assign({ n: 1, hp: 1, dmg: 1, land: 1 }, o || {}); const pop = made.pop, W = made.world, g = X.g, me = X.me, T = TOUGH(o.n), LIST = [], LIVE = [], id = ++ID, K = AF_TRIALS.land(o.land); let num = 0, up = false, stamp = -1;
    const kinds = s => { if (s === 'land') return K.sps[Math.floor(Math.random() * Math.min(3, K.sps.length))]; if (typeof s === 'number') return s; const i = D.species.findIndex(q => q.id === s || q.mon === s); return i < 0 ? K.sps[0] : i; };
    const kOf = () => { try { return pop && pop._dbg && pop._dbg.kOf ? pop._dbg.kOf(pop.level()) : null; } catch (e) { return null; } };
    const P = {
      id, scale: T, /* the living: one list, looked through once a frame (one that has just fallen may still be in it: ask m.dead) */ list() { if (stamp !== g.t) { stamp = g.t; let n = 0; for (const m of LIST) if (!m.dead) LIVE[n++] = m; LIVE.length = n; } return LIVE; }, alive() { let n = 0; for (const m of LIST) if (!m.dead) n++; return n; }, get roused() { return up; },
      add(sp, x, y, q) { q = q || {}; const i = kinds(sp), S = D.species[i]; if (!S || typeof MON === 'undefined' || !MON[S.mon]) return null; const role = q.role || 'hunt', sz = (q.size || 1) * (q.leader ? 1.35 : 1);
        const at = W && W.safe ? W.safe(x, y, 0, 2.5) || { x, y } : { x, y }, b = { kind: 'mon', trial: P, slot: -1, hab: -1, gen: 0, n: num++, sp: i, role, fl: 0, vis: true, tx: at.x, ty: at.y, hx: at.x, hy: at.y, fa: 0, sep: [0, 0], crumbs: [], ret: false, flee: null, calf: false, done: false, mode0: ['sentry', 'feed', 'rest', 'feed'][num % 4], on: q.on || null, wake: q.wake || 5.5, leader: !!q.leader };
        if (role === 'own' && q.ai) b.brain = q.ai;
        const m = X.spawnMon(S.mon, at.x, at.y, { af: b, pack: 90000 + id, aggro: role !== 'post' || up, mode: '' }); if (!m) return null; if (W && W.place) W.place(m, m.x, m.y, null); b.fl = m.fl | 0;
        const k = kOf() || { hp: 1, dmg: 1 }; m.maxhp = m.hp = m.maxhp * k.hp * T.hp * o.hp * (q.hp || 1) * (q.leader ? 5 : 1); m.dmg *= k.dmg * T.dmg * o.dmg * (q.dmg || 1); m.spd *= q.spd || 1; m.r *= sz; m.xp = 0; m.trial = true;
        try { const spc = typeof AF_SPECIES !== 'undefined' && AF_SPECIES.of(i); if (spc && spc.born) spc.born(m, b, { H: { x: at.x, y: at.y, ix: 0, n: 1, sp: i, d: o.land }, sp: spc }); } catch (e) {}
        LIST.push(m); LIVE.push(m); if (role !== 'own' && pop && pop.guest) pop.guest(m); return m; },
      /* all of them come: one saw the pet, or was hit */
      rouse() { if (up) return; up = true; for (const m of LIST) if (!m.dead && m.af.role === 'post') m.aggro = true; },
      /* they are gone: quiet = without a puff (the visit's end) */
      clear(quiet) { for (const m of LIST) if (!m.dead) { if (!quiet) X.part({ kind: 'smoke', x: m.x, y: m.y - 0.2, vx: 0, vy: -0.8, life: 0.6, max: 0.6, size: 0.5, color: 'rgba(222,232,214,' }); gone(m); } LIST.length = LIVE.length = 0; up = false; },
      /* the engine's question for one that is not roused (30t3 hands it on) */
      idle(m, dt, d) { const b = m.af; if (m.freeze > 0 || m.stun > 0) return; if (m.hp < m.maxhp - 0.01) { P.rouse(); return; }
        const dx = b.tx - m.x, dy = b.ty - m.y, dl = hyp(dx, dy); if (dl > 0.3) { const v = Math.min(dl, m.spd * (dl > 5 ? 1 : 0.5) * dt); X.moveEnt(m, dx / dl * v, dy / dl * v, m.mv || 0); m.mode = 'walk'; m.moved = true; if (Math.abs(dx) > 0.1) m.face = dx < 0 ? -1 : 1; } else { m.moved = false; m.mode = b.mode0; b.wt = (b.wt || 2 + Math.random() * 5) - dt; if (b.wt < 0) { b.wt = 3 + Math.random() * 6; const a = Math.random() * TAU, q = 0.5 + Math.random() * 0.7, x = b.hx + Math.cos(a) * q, y = b.hy + Math.sin(a) * q; if (!W || W.canStand(x, y, b.fl, 0.4)) { b.tx = x; b.ty = y; } b.fa = a; } }
        if (d < b.wake && !me.dead && !me.ride && (!W || W.sameFloor(m, me) && W.los(m, me))) P.rouse(); },
      /* the pet has gone far: they go back to their places and heal */
      calm() { if (!up) return; up = false; for (const m of LIST) if (!m.dead && m.af.role === 'post') { if (pop && pop._dbg) pop._dbg.strip(m); m.aggro = false; m.hp = m.maxhp; m.af.tx = m.af.hx; m.af.ty = m.af.hy; } },
      fell(m) { if (m.af.done) return; m.af.done = true; if (pop && pop.unguest) pop.unguest(m); if (pop && pop._dbg) pop._dbg.strip(m); if (m.af.on) { try { m.af.on(m); } catch (e) {} } if (P.on) { try { P.on(m); } catch (e) {} } },
      on: null,
    };
    function gone(m) { m.af.done = true; if (pop && pop.unguest) pop.unguest(m); if (pop && pop._dbg) pop._dbg.strip(m); m.afGone = true; m.dead = true; m.aggro = false; }
    return P;
  }
  return { pack, TOUGH };
})();
