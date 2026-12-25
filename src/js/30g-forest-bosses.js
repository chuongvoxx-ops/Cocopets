/* ---------- AF_BOSS and the module `bosses`: the Ancient Forest's roaming mini-bosses (W4; docs/FOREST.md "W4") ----------
   Seven species, three in the forest at a time. The hunt director (30h) is the one authority on who they are, where they are
   and how hurt they are; this file gives the ones near the player a BODY in the engine and runs their MOVES.
     AF_BOSS            pure (no engine, runs in node): shapes, the stat template, the per-boss registry and THE MOVE RUNNER.
     AF.mod('bosses')   the bodies (on the engine's makeBoss(..., { lesser: true }) path: a kill never ends the stage), the engine's
                        hooks (boss, drawBoss, onKill), the adapter the director asks (body, live, rival, pick, retire, spawn,
                        despawn, stats), flight, the clash, the bars, the telegraphs.

   THE PER-BOSS CONTRACT   A boss file (30g1 .. 30g7) calls AF_BOSS.def(id, spec) once at load; `id` is AF_DATA.bosses[].id.
     spec = {
       r        body radius in tiles (the engine's hit circle; for a long body, its head)
       speed    tiles/s when repositioning;  turn  rad/s (also the rate it tracks a target during a wind-up, before the aim locks)
       far      metres: "a distant pet" for the policy;  leash  tiles from the arena's centre it will fight in (default 13)
       col      { tell, edge, body, bar }: telegraph fill, telegraph edge, a body colour, the HP bar's end colour
       policy   the priority policy AS DATA, tried in order: [{ m | alt: [m, m], when: fact | [facts], after: m, late: true, early: true }]
                facts: open (first cast of an engagement), miss (the last cast struck nothing), contact, far, near, flanked,
                circling, still, chased (the pet comes on), kited (it runs from the body); after: the move just cast; late: the sixth-move condition; alt: taken in turn at each opening
       fallback [m, ..] tried in order when no rule gives a legal move
       moves    six, in the order of AF_DATA.bosses[].moves (which holds the seconds w / a / r / cd and the power p):
         { range: [min, max] metres to the target at which it may be chosen,  aim: 'pet' (default) | 'keep' (cast as it stands)
           aim      may also be (c) => the heading it turns to in the wind-up (a tail's blow), rate: rad/s in place of spec.turn
           room     optional: metres of open way it needs towards the target (env.way), or it is not chosen
           commit   seconds before the wind-up ends at which the aim locks (default 0.3: always before impact)
           ok(f, b) optional extra condition on the facts;  chain(f) optional: true, and no breath is drawn after its recovery (a pet that
                    has got behind the body is still behind it when the next move is chosen)
           begin(c, env) at every aim (idempotent): choose a side, a centre ... into c
                    env.way(b, x0, y0, x1, y1, pad) -> [x, y] (tiles): how far the body gets from the one place towards the other over ground it may walk (its
                    own mover, dry: no wall, no edge, its leash, no camp). A leap lands there and is drawn there; env.step then takes it along that line
                    env.prop(c, { x, y, r, h, hp, onBreak }) -> a thing the player can break, gone with the cast (c.at == null: the cast is only being weighed)
           subs(c)  -> the sub-hits: [{ g, t0, t1, s(u), sw, ground, push: [localAngle | 'in' | 'out', metres], fx }]
                    g: the sub-hit's number (a victim takes each number once a cast; power is divided by how many numbers there are)
                    t0, t1: seconds from the start of the active window;  s(u): the volume at u = 0..1 of that window (one shape
                    or a list; absent: sw all along);  sw: everything it sweeps (WHAT IS DRAWN AS THE TELEGRAPH: the test compares)
                    ground: a low volume, a hop clears it;  fx: 'crack' | 'splash' | 'burst' | 'bolt' where it strikes
           act(c, u, dt, env)  the body's own motion during the active window (a rush: env.step; c.cut = true ends it early)
           safe     [[x, y, note]] metres in the cast's frame (x ahead, y to its right): where the stated counter stands (tests)
           tell     the tell in words (drawn over the body during the wind-up, with the move's name) }
       facts(m)  optional: facts of its own for the policy (m: the body), beside the ones above
       roam      optional: true, or the districts whose arenas it may stand in beyond AF_POP.C.BEASTS (30h asks)
       fx(kit), ahead(band)   optional: its own six effects, and the pieces to paint before its first blow (30g9)
       draw(c, b, V)   the body, V = { X, Y, T (px a tile), t, pose: { k, ix, u, side }, gl }  (k: idle | walk | tell | strike |
                       recover | stun | stagger | call | run | threat | exposed)
       soft(c)   optional: true while it lies open (c: the cast in hand, or null): a stagger then lasts twice as long
       spawn(b)  optional: per-body state (a spline's history ...);  frame(b, dt) optional: per frame (keeps that state) }
     Shapes come from the cast: c.lane(x, y, a, len, w) and c.sect(x, y, r0, r1, a, h, gapA, gapH) take METRES and local angles and
     give world shapes in tiles (x S): nothing is retyped. c.poly([[x, y], ..], mid) is any outline (a curved ribbon, a fork) as ONE area, so
     that it is drawn without seams; mid: the points of its middle line, for the effects. c.stand(x, y) says whether the cast's floor holds there. c.th is the committed aim, c.ox / c.oy the origin, c.tx / c.ty where the
     target stood when the aim locked, c.side its side (+1 right, -1 left), c.b the body.

   THE RULES (the brief's, each with its test in tests/_forest-boss*.js)
     seconds     wind-up / active / recovery from AF_DATA, cooldown from the cast's start; never the same move twice running; the sixth
                 move needs HP under 60% AND the first retreat spent; a move is chosen only in range, off cooldown, and safe to
                 resolve (the target on the boss's own floor, in sight); otherwise it repositions, turns or breathes
     power       stats(L).dmg = 12% of a reference pet's health at the boss's level, x the move's power, divided by its sub-hits;
                 one resolution a cast, a victim and a sub-hit, at first contact (never damage every frame), through the game's own
                 hurtPet (dodge, i-frames, jump-clears-ground, defence, wards, knockout) and hitMon
     aim         locked before impact; volumes live on the floor the cast was made on (never through another floor)
     stale       a flight, a death, an unload or a stagger in a wind-up drops the cast and everything it had on the ground
     HP          the director's: the body reports what it lost (af:boss:hit) and mirrors hunt.actor(id).hp. Level clamp(L + 2),
                 health 80 s of the party's best pet's damage (stats), both frozen from the first blow (the director keeps hpMax; the
                 level rides in the actor's saved fx as `lv`) through pursuit, clash, unload and reload ---------- */
const AF_BOSS = (() => {
  const D = AF_DATA, S = D.S, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const angd = (a, b) => { let d = (a - b) % TAU; if (d > PI) d -= TAU; else if (d < -PI) d += TAU; return d; };
  const C = {
    BASE: 0.12,            // one reference boss hit: 12% of the reference pet's health, before defence
    LATE: 0.6,             // the sixth move: HP under 60% (and the first retreat spent)
    COMMIT: 0.3,           // the aim locks this long before the wind-up ends
    BREATH: 0.5,           // between a recovery and the next wind-up
    HUNT_S: 80,            // the solo hunt the health is sized for (60-100 s)
    DPS_K: 6.6, GEAR_P: 1.3, GEAR_MAX: 12,   // what a pet takes off a beast in a second of a real fight, leaving every warning: measured in the game (tests/_forest-hunt-dps.js,
                           // 60 fights, levels 36 and 117) at 5.4 x the reference attack x gear^1.55, whatever the level; gear = the party's best attack over the reference
                           // pet's (1 bare, 2 at a second or third stage with a 4-star weapon, 5.4 at the last stage with a full 6-star). Health goes with gear^1.3: a lone
                           // pet fights 98 s bare, 82 s at 2, 74 s at 3, 64 s at 5.4: always inside the brief's 60-100, and better gear is still felt
    LMAX: 200, LPLUS: 2,
    AGGRO: 9, KEEP: 16, LOSE_S: 4, LEASH: 13,        // tiles: notices at 18 m, holds to 32 m, gives up after 4 s
    RESIST_S: 20, STAGGER_S: 0.6, WALL_STUN: 1.2,
    RESET_S: 6,            // no target for this long: the next cast is an opening again
    FLEE_V: 4.3 * 1.15,    // tiles/s: the director's flight speed
    THREAT_S: 1.5, EXPOSE_S: 2.5, STATION: 4.5, LANE_W: 2, LANE_R0: 2.5,   // the clash: stations either side of the centre; the safe lane (4 m wide)
    PREP_S: 0.8, GRACE_S: 1.3,                       // a clash cast may step into range first; its outcome is reported inside the director's grace
  };
  /* the existing level tables (02d petCombat's base: health 80 + 12 L, attack 8 + 1.6 L at stage 1, no gear) */
  const ref = L => ({ hp: 80 + 12 * L, atk: 8 + 1.6 * L });
  const level = L => clamp(Math.round(+L || 1) + C.LPLUS, 1, C.LMAX);          // clamp(L + 2)
  const stats = (Lb, gear) => { const L = clamp(Math.round(+Lb || 1), 1, C.LMAX), r = ref(L), q = clamp(+gear || 1, 1, C.GEAR_MAX); return { L, hp: Math.round(C.HUNT_S * C.DPS_K * Math.pow(q, C.GEAR_P) * r.atk), dmg: C.BASE * r.hp }; };

  /* ---- shapes, in world tiles: a lane (a rectangle from a point along an angle) and a sector (ring, disc, cone; a gap) ---- */
  const lane = (x, y, a, len, w) => ({ k: 0, x, y, a, len, w });
  const sect = (x, y, r0, r1, a, h, ga, gh) => ({ k: 1, x, y, r0, r1, a: a || 0, h: h == null ? PI : h, ga: ga || 0, gh: gh || 0 });
  /* any outline, in tiles; x, y, a, r1 (its first middle point and how far it reaches) serve whoever asks for a place in it */
  const poly = (pts, mid) => { const m = mid && mid.length ? mid : pts, e = m[m.length - 1], p = m[0]; let r1 = 0; for (const q of pts) r1 = Math.max(r1, hyp(q[0] - p[0], q[1] - p[1])); return { k: 2, pts, mid: m, x: p[0], y: p[1], a: Math.atan2(e[1] - p[1], e[0] - p[0]), r0: 0, r1, h: PI, ga: 0, gh: 0 }; };
  function inPoly(s, px, py, pr) {
    const P = s.pts, n = P.length; let ins = false, d2 = Infinity;
    for (let i = 0, j = n - 1; i < n; j = i++) { const [ax, ay] = P[j], [bx, by] = P[i]; if ((by > py) !== (ay > py) && px < (ax - bx) * (py - by) / (ay - by) + bx) ins = !ins;
      const ex = bx - ax, ey = by - ay, l = ex * ex + ey * ey, u = l > 0 ? clamp(((px - ax) * ex + (py - ay) * ey) / l, 0, 1) : 0, qx = px - ax - ex * u, qy = py - ay - ey * u; d2 = Math.min(d2, qx * qx + qy * qy); }
    return pr >= 0 ? ins || d2 < pr * pr : ins && d2 > pr * pr;
  }
  function inShape(s, px, py, pr) {
    if (s.k === 2) return inPoly(s, px, py, pr);
    const dx = px - s.x, dy = py - s.y;
    if (s.k === 0) { const ca = Math.cos(s.a), sa = Math.sin(s.a), al = dx * ca + dy * sa, of = Math.abs(dy * ca - dx * sa); return al > -pr && al < s.len + pr && of < s.w / 2 + pr; }
    const d = hyp(dx, dy); if (d > s.r1 + pr || d < s.r0 - pr) return false;
    const th = Math.atan2(dy, dx), k = pr / Math.max(0.5, d);
    if (s.h < PI && Math.abs(angd(th, s.a)) > s.h + k) return false;
    if (s.gh > 0 && Math.abs(angd(th, s.ga)) < s.gh - k) return false;
    return true;
  }
  const inAny = (sh, px, py, pr) => { if (!sh) return false; if (Array.isArray(sh)) { for (const s of sh) if (inShape(s, px, py, pr)) return true; return false; } return inShape(sh, px, py, pr); };

  /* ---- the registry ---- */
  const DEFS = {};
  function def(id, spec) { const sp = D.bosses.findIndex(b => b.id === id); if (sp < 0) throw new Error('AF_BOSS.def: unknown boss ' + id); if (!spec.moves || spec.moves.length !== 6) throw new Error('AF_BOSS.def: ' + id + ' needs six moves'); spec.id = id; spec.sp = sp; spec.data = D.bosses[sp]; DEFS[id] = spec; return spec; }
  const of = sp => { const b = D.bosses[typeof sp === 'number' ? sp : D.bosses.findIndex(x => x.id === sp)]; return b ? DEFS[b.id] || null : GUESTS[sp] || null; };
  /* vNEXT HD: a beast of another place on this runner (Rift 2's Pavonis, 339b): its own data beside it, NOT in D.bosses: the forest's lists, hunts, trophies and saves go by number and never
     see it; only of('its name') and the effects' table (DEFS, by name) do */
  const GUESTS = {}; function guest(id, spec, data) { if (D.bosses.some(b => b.id === id)) throw new Error('AF_BOSS.guest: ' + id + ' is the forest\'s'); if (!spec.moves || spec.moves.length !== 6 || !data.moves || data.moves.length !== 6) throw new Error('AF_BOSS.guest: ' + id + ' needs six moves'); spec.id = id; spec.sp = -1; spec.guest = true; spec.data = data; DEFS[id] = GUESTS[id] = spec; return spec; }

  /* ---- a cast's frame: metres and local angles in, world tiles out ---- */
  function frame(c, th, ox, oy) {
    const ca = Math.cos(th), sa = Math.sin(th); c.th = th; c.ox = ox; c.oy = oy;
    c.px = (x, y) => ox + (x * ca - y * sa) * S; c.py = (x, y) => oy + (x * sa + y * ca) * S;
    c.lane = (x, y, a, len, w) => lane(c.px(x, y), c.py(x, y), th + a, len * S, w * S);
    c.sect = (x, y, r0, r1, a, h, ga, gh) => sect(c.px(x, y), c.py(x, y), r0 * S, r1 * S, th + (a || 0), h, ga == null ? 0 : th + ga, gh || 0);
    c.poly = (pts, mid) => poly(pts.map(p => [c.px(p[0], p[1]), c.py(p[0], p[1])]), mid && mid.map(p => [c.px(p[0], p[1]), c.py(p[0], p[1])]));
    /* the target's place in the cast's own frame, metres */
    c.loc = (x, y) => { const dx = (x - ox) / S, dy = (y - oy) / S; return [dx * ca + dy * sa, dy * ca - dx * sa]; };
  }

  /* ---- THE MOVE RUNNER: one a body. b = { x, y, a (heading), r } is moved through env.step only.
     env: now() s; dmg() one reference hit; late() the sixth-move condition; reach(b, tgt) same floor and in sight;
          victims(c) -> [{ key, ref, x, y, r, air }]; level(v, c) on the cast's floor; hurt(v, dmg, c, sub) -> landed;
          step(b, dx, dy) -> blocked; push(v, angle, tiles); fx(kind, c, sub); miss(c) (a keyed cast that struck nobody) ---- */
  function runner(spec, b, env) {
    const MV = spec.data.moves, R = { c: null, cd: [0, 0, 0, 0, 0, 0], last: -1, n: 0, opens: 0, breath: 0, stun: 0, calm: 0, landed: true, intent: 'idle', hist: [], casts: 0 };
    const turnTo = (x, y, dt, rate) => { const want = Math.atan2(y - b.y, x - b.x), d = angd(want, b.a), m = (rate || spec.turn || 3) * dt; b.a += clamp(d, -m, m); return Math.abs(d) <= m + 1e-9; };
    function sample(tgt, now) { const h = R.hist; if (!h.length || now - h[h.length - 1][0] >= 0.25) { h.push([now, tgt.x, tgt.y, Math.atan2(tgt.y - b.y, tgt.x - b.x)]); while (h.length && now - h[0][0] > 1.6) h.shift(); } }
    function facts(tgt) {
      const dx = tgt.x - b.x, dy = tgt.y - b.y, d = hyp(dx, dy) / S, brg = angd(Math.atan2(dy, dx), b.a), h = R.hist;
      let path = 0, turn = 0; for (let i = 1; i < h.length; i++) { path += hyp(h[i][1] - h[i - 1][1], h[i][2] - h[i - 1][2]); turn += Math.abs(angd(h[i][3], h[i - 1][3])); }
      const span = h.length > 1 ? h[h.length - 1][0] - h[0][0] : 0;
      const f = { d, brg, open: R.n === 0, miss: R.n > 0 && !R.landed, contact: d < b.r / S + 1.6, far: d >= (spec.far || 9), near: d < (spec.far || 9), flanked: Math.abs(brg) > 1.2,
        chased: span >= 0.7 && d < 10 && hyp(h[0][1] - b.x, h[0][2] - b.y) / S - d >= 1.5, kited: span >= 0.7 && d - hyp(h[0][1] - b.x, h[0][2] - b.y) / S >= 1.5,      // the pet's own steps towards the body, or away from it, whatever the body did
        circling: span >= 1 && turn >= 1 && d < 14, still: span >= 1.2 && path / S < 1.5, last: R.last, late: !!env.late() };
      return spec.facts ? Object.assign(f, spec.facts(b)) : f;
    }
    function legal(ix, f, tgt, now) { const m = spec.moves[ix]; return (ix < 5 || f.late) && now >= R.cd[ix] && ix !== R.last && f.d >= m.range[0] && f.d <= m.range[1] && (!m.ok || m.ok(f, b)) && env.reach(b, tgt) && (!m.room || !env.way || roomy(m.room * S, tgt)); }
    function roomy(l, tgt) { const a = Math.atan2(tgt.y - b.y, tgt.x - b.x), p = env.way(b, b.x, b.y, b.x + Math.cos(a) * l, b.y + Math.sin(a) * l); return hyp(p[0] - b.x, p[1] - b.y) > l - 0.12; }
    function choose(f, tgt, now) {
      for (const r of spec.policy) {
        if (r.late && !f.late) continue; if (r.early && f.late) continue; if (r.after != null && f.last !== r.after) continue;
        if (r.when) { const w = Array.isArray(r.when) ? r.when : [r.when]; let ok = true; for (const k of w) if (!f[k]) { ok = false; break; } if (!ok) continue; }
        const m = r.alt ? r.alt[R.opens % r.alt.length] : r.m; if (legal(m, f, tgt, now)) return m;
      }
      for (const m of spec.fallback) if (legal(m, f, tgt, now)) return m;
      return -1;
    }
    /* the aim: followed while the wind-up runs, locked COMMIT s before it ends */
    function aim(c) { const t = c.tgt; if (t) { c.tx = t.x; c.ty = t.y; } const l0 = [(c.tx - b.x), (c.ty - b.y)], ca = Math.cos(b.a), sa = Math.sin(b.a); c.side = l0[1] * ca - l0[0] * sa >= 0 ? 1 : -1;
      frame(c, b.a, b.x, b.y); c.stand = (x, y) => (env.stand ? env.stand(b, c.px(x, y), c.py(x, y)) : true); if (c.mv.begin) c.mv.begin(c, env); c.subs = c.mv.subs(c); if (!c.ng) { const gs = new Set(); for (const s of c.subs) gs.add(s.g); c.ng = gs.size; c.dmg = env.dmg() * c.M.p / c.ng; } }
    /* (AF-int) the blows a cast from here would strike, before it is begun: each sub-hit's swept volume (a low one left out: a hop
       is always its way out). Nothing is changed by asking */
    function blowsOf(subs) { const m = new Map(); for (const s of subs) { if (s.ground || !s.sw) continue; const a = m.get(s) || []; m.set(s, a.concat(s.sw)); } return Array.from(m.values()); }
    function probe(ix, tgt) { const c = { ix, mv: spec.moves[ix], M: MV[ix], b, t: 0, ph: 0, tgt, tx: tgt.x, ty: tgt.y, extra: 0 }; aim(c); return blowsOf(c.subs); }
    function start(ix, tgt, o) {
      const now = env.now(), M = MV[ix], c = { ix, mv: spec.moves[ix], M, b, t: 0, ph: 0, tgt, tx: tgt ? tgt.x : b.x + Math.cos(b.a), ty: tgt ? tgt.y : b.y + Math.sin(b.a), key: (o && o.key) || '', committed: false, done: new Set(), hits: 0, landed: 0, extra: 0, cut: false, endAt: M.w + M.a + M.r, at: now, fl: 0, afq: 0 };
      if (R.n === 0) R.opens++; R.c = c; R.cd[ix] = now + M.cd; R.last = ix; R.n++; R.casts++; aim(c); env.fx('tell', c, null); return c;
    }
    function resolve(c, ta) {
      for (const sub of c.subs) {
        if (ta < sub.t0) continue; if (!sub.on) { sub.on = true; env.fx('sub', c, sub); }
        if (ta > sub.t1 + 1e-9) continue;
        const sh = sub.s ? sub.s(sub.t1 > sub.t0 ? clamp((ta - sub.t0) / (sub.t1 - sub.t0), 0, 1) : 1) : sub.sw; if (!sh) continue;
        for (const v of env.victims(c)) { const k = v.key + ':' + sub.g; if (c.done.has(k)) continue; if (!inAny(sh, v.x, v.y, v.r) || !env.level(v, c)) continue;
          c.done.add(k); c.hits++; if (env.hurt(v, c.dmg, c, sub)) { if (v.ref === c.tgt) c.landed++; if (sub.push) env.push(v, sub.push[0] === 'in' ? Math.atan2(sh.y - v.y, sh.x - v.x) : sub.push[0] === 'out' ? Math.atan2(v.y - sh.y, v.x - sh.x) : c.th + sub.push[0], sub.push[1] * S); } }
      }
    }
    function advance(c, dt) {
      const M = c.M; c.t += dt;
      if (!c.committed) { if (typeof c.mv.aim === 'function') { if (c.tgt) { const w = c.mv.aim(c); turnTo(b.x + Math.cos(w), b.y + Math.sin(w), dt, c.mv.rate); } } else if (c.mv.aim !== 'keep' && c.tgt) turnTo(c.tgt.x, c.tgt.y, dt); aim(c); if (c.t >= M.w - (c.mv.commit != null ? c.mv.commit : C.COMMIT)) { c.committed = true; const lv = env.floor ? env.floor(b) : null; if (lv) { c.fl = lv.fl; c.afq = lv.afq; } env.fx('commit', c, null); } }
      if (c.ph === 0 && c.t >= M.w) { c.ph = 1; env.fx('strike', c, null); }
      if (c.ph === 1) { const ta = c.t - M.w; if (c.mv.act) c.mv.act(c, clamp(ta / M.a, 0, 1), dt, env); resolve(c, ta);
        if (c.t >= M.w + M.a || c.cut) { c.ph = 2; c.endAt = c.t + M.r + c.extra; R.landed = c.landed > 0; if (c.key && !c.reported) { c.reported = true; env.miss(c); } env.fx('end', c, null); } }
      if (c.ph === 2 && c.t >= c.endAt) { R.c = null; R.breath = env.now() + (c.mv.chain && c.tgt && c.mv.chain(facts(c.tgt)) ? 0 : C.BREATH); }
    }
    Object.assign(R, {
      spec, facts, choose, legal, probe, blowsOf,
      tick(dt, tgt) {
        const now = env.now(); if (tgt) sample(tgt, now);
        if (now < R.stun) { R.intent = 'stun'; return; }
        if (R.c) { advance(R.c, dt); R.intent = 'cast'; return; }
        if (!tgt) { R.calm += dt; if (R.calm > C.RESET_S) R.n = 0; R.intent = 'idle'; return; }
        R.calm = 0; turnTo(tgt.x, tgt.y, dt);
        if (now < R.breath) { R.intent = 'breathe'; return; }
        if (R.n >= (spec.cycle || 5)) R.n = 0;                                  // the policy comes round: the next cast is an opening again
        const f = facts(tgt), ix = choose(f, tgt, now); if (ix >= 0) { if (env.shuts && env.shuts(probe(ix, tgt), MV[ix].w)) { R.breath = now + 0.25; R.waits = (R.waits | 0) + 1; R.intent = 'breathe'; return; }   /* (AF-int: with a trap already up it would close the last way out: it waits) */
          start(ix, tgt, null); R.intent = 'cast'; return; }
        /* nothing legal: step into (or out of) the range of a move that is ready, else breathe */
        let want = 0; for (let i = 0; i < 6 && !want; i++) { if ((i === 5 && !f.late) || now < R.cd[i] || i === R.last) continue; const m = spec.moves[i]; if (f.d > m.range[1]) want = 1; else if (f.d < m.range[0]) want = -1; }
        if (!want && f.d > (spec.far || 9) * 1.6) want = 1;
        if (want) { const a = Math.atan2(tgt.y - b.y, tgt.x - b.x), v = (spec.speed || 3) * dt * want; env.step(b, Math.cos(a) * v, Math.sin(a) * v); R.intent = want > 0 ? 'approach' : 'backoff'; } else R.intent = 'breathe';
      },
      /* a cast ordered from outside (a clash exchange, a test): any move, whatever its cooldown; refused while another is winding up or live */
      cast(ix, tgt, o) { if (!(ix >= 0 && ix < 6)) return null; if (env.now() < R.stun) return null; if (R.c && R.c.ph < 2) return null; R.c = null; return start(ix, tgt, o); },
      /* everything this body has on the ground is gone at once (flight, death, unload) */
      retire() { const c = R.c; if (c) { c.dead = true; if (c.key && !c.reported) { c.reported = true; env.miss(c); } R.c = null; env.fx('retire', c, null); } R.breath = env.now() + C.BREATH; },
      /* a stagger: a wind-up is lost (its cooldown is spent), a live volume runs out; nothing new for s seconds */
      stagger(s) { const c = R.c; if (c && c.ph === 0) { c.dead = true; if (c.key && !c.reported) { c.reported = true; env.miss(c); } R.c = null; R.landed = false; env.fx('retire', c, null); } R.stun = Math.max(R.stun, env.now() + (s || C.STAGGER_S)); },
      reset() { R.n = 0; R.hist.length = 0; },
      busy: () => !!R.c && R.c.ph < 2,
    });
    return R;
  }
  /* heavy as the director counts it (a move of power 1.2 or more) */
  const heavy = (sp, ix) => D.bosses[sp].moves[ix].p >= 1.2;
  /* the plain painters the bodies share (Canvas 2D; units are whatever the context is scaled to) */
  const art = {
    ell(c, x, y, rx, ry, fill, line, lw) { c.beginPath(); c.ellipse(x, y, rx, ry, 0, 0, TAU); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 0.06; c.stroke(); } },
    poly(c, pts, fill, line, lw) { c.beginPath(); for (let i = 0; i < pts.length; i++) { if (i) c.lineTo(pts[i][0], pts[i][1]); else c.moveTo(pts[i][0], pts[i][1]); } c.closePath(); if (fill) { c.fillStyle = fill; c.fill(); } if (line) { c.strokeStyle = line; c.lineWidth = lw || 0.06; c.stroke(); } },
  };
  return { C, S, ref, level, stats, lane, sect, poly, inShape, inAny, angd, def, guest, of, DEFS, frame, runner, heavy, art };
})();

AF.mod('bosses', (X, made) => {
  const C = AF_BOSS.C, D = AF_DATA, S = D.S, PI = Math.PI, TAU = PI * 2, hyp = Math.hypot, angd = AF_BOSS.angd;
  const me = X.me, g = X.g, W = made.world || null;
  const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
  const bodies = new Map(), gone = [], Wm = typeof AF_WARM !== 'undefined' ? AF_WARM : null;      // (Wm: the models made ahead, 30g95)
  const H = () => made.hunt || null, camp = () => made.camp || null;
  const call = (fn, a, b, c2, d, e, f) => { if (typeof X[fn] !== 'function') { AF.miss('X.' + fn); return undefined; } try { return X[fn](a, b, c2, d, e, f); } catch (err) { AF.miss('X.' + fn + ': ' + err.message); return undefined; } };
  const FL = () => (X.F && X.F.forest && X.F.forest.L) || 1;
  const partyL = () => (made.pop && made.pop.level ? made.pop.level() : FL());
  /* the party's best attack over the reference pet's at the party's level, in tenths (1: no better than its level) */
  const gear = () => { let a = 0; try { const p = X.party ? X.party() : null; if (p) for (const q of p) if (q && q.ST && q.ST.atk > a) a = q.ST.atk; } catch (e) {} return a > 0 ? Math.round(clamp(a / AF_BOSS.ref(partyL()).atk, 1, C.GEAR_MAX) * 10) / 10 : 1; };
  const zq = e => { if (W) W.zOf(e); return e.afq || 0; };
  const sameLevel = (a, b) => (W ? W.sameFloor(a, b) : true);
  const sight = (a, b) => (W ? W.los(a, b) : true);
  const inCamp = (x, y) => { const c = camp(); try { return !!(c && c.protect && c.protect(x, y)); } catch (e) { return false; } };
  const actor = id => { const h = H(); return h && h.actor ? h.actor(id) : null; };

  /* ---------- what a cast does to the world ---------- */
  function fx(b, kind, c, sub) {
    /*<FA-props>*/ if (typeof AF_FX !== 'undefined' && AF_FX.boss(b, kind, c, sub)) { if (kind === 'sub') call('shake', 4, 0.15); return; } /*</FA-props>*/
    const col = b.spec.col.tell;
    if (kind === 'tell') { const e = { id: b.id, sp: b.sp, move: c.ix, name: c.M.name, key: c.key || null }; AF.emit('af:boss:cast', e); if (!e.heard /* (30k4 gives the move its own warning: the plain hum only without it) */ && X.sfx && X.sfx.hum) try { X.sfx.hum(); } catch (e) {} return; }
    if (kind === 'retire') { b.pose.k = 'idle'; return; }
    if (kind === 'strike') { call('shake', 3, 0.12); return; }
    if (kind === 'sub' && sub) { const sh0 = sub.s ? sub.s(0) : sub.sw, sh = Array.isArray(sh0) ? sh0[0] : sh0; if (!sh) return;
      const cx = sh.k === 0 ? sh.x + Math.cos(sh.a) * sh.len * 0.5 : sh.x, cy = sh.k === 0 ? sh.y + Math.sin(sh.a) * sh.len * 0.5 : sh.y, r = sh.k === 0 ? sh.w : Math.min(sh.r1, 3);
      if (sub.fx === 'splash') call('splash', cx, cy, r); else if (sub.fx === 'burst') call('boom', cx, cy, r, col, '#FFFFFF', { n: 12, shake: 5 }); else if (sub.fx === 'crack') { call('ring', cx, cy, 0.3, r, 0.3, col, 0.2); call('sparks', cx, cy, col, 10, 5); call('shake', 4, 0.15); } else call('ring', cx, cy, 0.2, r, 0.25, col, 0.15);
      return; }
    if (kind === 'wall') { call('boom', b.m.x + Math.cos(b.m.a) * b.m.r, b.m.y + Math.sin(b.m.a) * b.m.r, 1.2, '#C9B48A', '#FFFFFF', { n: 14, shake: 8 }); call('text', b.m.x, b.m.y - b.m.r - 0.5, 'Stunned!', '#FFE9A0', 14); b.flex = g.t; }
  }
  /* the safe lane of a clash: a strip from near the arena's centre outwards, away from the loser's way out; nothing strikes in it */
  let CL = null;
  const inLane = (x, y) => { if (!CL) return false; const dx = x - CL.x, dy = y - CL.y, al = dx * CL.ux + dy * CL.uy, of = Math.abs(dy * CL.ux - dx * CL.uy); return al >= C.LANE_R0 && al <= CL.len && of <= C.LANE_W / 2; };
  function rivalHit(b, v, c) {
    if (!c.key || c.reported) return false;            // outside the director's schedule a blow on a rival is a picture only
    const h = H(), ob = v.body, om = ob.m, want = Math.round(om.maxhp * 0.02 * c.M.p), stag = !!(ob.R.c && ob.R.c.ph === 0);
    c.reported = true; ob.by = 'rival';
    call('hitMon', om, Math.max(0, Math.min(want, (om.hp - 1) / 1.3)), { flat: true, noCrit: true, src: 'hazard', noAggro: true, afAny: true, noText: true });
    ob.hpSeen = om.hp; ob.by = '';
    const ok = h && h.exchange ? h.exchange(c.key, { landed: true, dmg: want, stagger: stag }) : false;
    if (ok && stag) stagger(ob, 0.8, 'rival');
    call('sparks', om.x, om.y, b.spec.col.tell, 12, 6); call('text', om.x, om.y - om.r - 0.4, ok ? 'Struck!' : '', '#FFFFFF', 13);
    return true;
  }
  const envOf = b => ({
    now: () => g.t,
    dmg: () => b.dmg,
    late: () => { if (b.late != null) return !!b.late; const A = actor(b.id); return A ? A.used.includes(65) && A.hp < C.LATE * A.hpMax : !!b.fled && b.m.hp < C.LATE * b.m.maxhp; },
    reach: (m, t) => sameLevel(m, t) && sight(m, t),
    shuts: (blows, w) => { const Tv = made.traverse; return !!(Tv && Tv.castShuts && Tv.castShuts(blows, Math.min(3.4, 4.3 * w * 0.8))); },   // (AF-int: the pet's reach in that wind-up, as the traps measure it)
    floor: m => ({ fl: m.fl | 0, afq: zq(m) }),
    stand: (m, x, y) => !W || (W.canStand(x, y, m.fl | 0, 0.3) && Math.abs(W.h(x, y, m.fl | 0) * 4 - zq(m)) <= 11),   // on the body's floor, and within the height at which a blow there counts (level)
    victims: c => { const out = []; if (!me.dead) out.push({ key: 'pet', ref: me, x: me.x, y: me.y, r: me.r, pet: true }); if (b.clash) { const ob = bodies.get(b.clash.other); if (ob && !ob.m.dead) out.push({ key: ob.id, ref: ob.m, x: ob.m.x, y: ob.m.y, r: ob.m.r, body: ob }); } return out; },
    level: (v, c) => !W || ((v.ref.fl | 0) === c.fl && Math.abs(zq(v.ref) - c.afq) <= 12),
    hurt: (v, dmg, c, sub) => { if (v.pet) { if (inLane(v.x, v.y)) return false; return !!call('hurtPet', dmg, b.m, { ground: !!sub.ground, afAny: true }); } return rivalHit(b, v, c); },
    step: (m, dx, dy) => stepBody(b, dx, dy),
    way: (m, x0, y0, x1, y1, pad) => wayOf(b, x0, y0, x1, y1, pad),
    prop: (c, o) => propOf(b, c, o),
    push: (v, a, d) => { if (!v.pet || !X.push) return; const q = shove(a, d); if (q > 0.05) X.push(a, q); },
    pull: (v, x, y, d) => { if (!v.pet || me.dead || me.ride || (X.jumpAir && X.jumpAir())) return; const dx = x - me.x, dy = y - me.y, l = hyp(dx, dy); if (l > 0.3 && X.moveEnt) X.moveEnt(me, dx / l * d, dy / l * d, 0); },
    fx: (k, c, sub) => { if ((k === 'end' || k === 'retire') && c && c.props) { for (const q of c.props) { q.broken = true; q.own = null; } c.props = null; } if (k === 'sub' && sub && !sub.sw) return; fx(b, k, c, sub); },      // (a sub-hit without a volume: silenced before its time)
    miss: c => { const h = H(); if (h && h.exchange) h.exchange(c.key, { landed: false }); },
  });
  /* a body's own step: the engine's mover (the world's walk rule: no ledge over a metre down), kept on its arena and out of a camp */
  function stepBody(b, dx, dy) {
    if (hyp(dx, dy) < 1e-6) return false;                                       // (a step lost in rounding is no wall)
    const m = b.m, nx = m.x + dx, ny = m.y + dy;
    if (b.home) { const d0 = hyp(m.x - b.home.x, m.y - b.home.y), d1 = hyp(nx - b.home.x, ny - b.home.y); if (d1 > (b.spec.leash || C.LEASH) && d1 > d0) return true; }
    if (inCamp(nx, ny)) return true;
    const x0 = m.x, y0 = m.y; let hit = false;
    if (X.moveEnt) hit = !!X.moveEnt(m, dx, dy, 0); else { m.x = nx; m.y = ny; }
    if (hit === false && hyp(m.x - x0, m.y - y0) < hyp(dx, dy) * 0.5) hit = true;
    return hit;
  }

  /* things a cast sets out for the player to break (the engine's breakables: blows, shots and areas find them). They lie in a pool: the engine
     keeps every one it was ever given. A pet on another level does not break one */
  const PROPS = [];
  function propOf(b, c, o) {
    if (!X.breakable) return null; let q = PROPS.find(p => p.broken && !p.own); if (!q) { q = X.breakable({ x: o.x, y: o.y, r: o.r, h: o.h, hp: o.hp, el: o.el || 'shadow', onBreak: w => { const k = q.own; if (!k) return; if (!sameLevel(k.b.m, me)) { q.broken = false; q.hp = k.o.hp; return; } q.own = null; if (k.o.onBreak) k.o.onBreak(w); } }); if (!q) return null; PROPS.push(q); if (X.propBody) X.propBody(q, o.r, o.h); }
    q.x = o.x; q.y = o.y; q.r = o.r; q.h = o.h; q.hp = o.hp; q.flash = 0; q.broken = false; q.own = { b, o }; (c.props || (c.props = [])).push(q); return q;
  }
  /* the same step taken by nobody: how far along a line this body could go (a tenth of a tile at a time, the mover's own rule) */
  function wayOf(b, x0, y0, x1, y1, pad) {      // (pad: room to spare beside it, tiles: a flight at any frame rate; and then every place on the way is one it can stand on with all its width)
    const m = b.m, q = { m: { x: m.x, y: m.y, r: m.r + (pad || 0), fl: m.fl | 0, mv: m.mv, af: m.af, afq: m.afq, afx: m.afx, afy: m.afy }, home: b.home, spec: b.spec }, e = q.m;
    if (hyp(x0 - m.x, y0 - m.y) > 1e-3) stepBody(q, x0 - m.x, y0 - m.y);          // (the start of a second leap: the first one's landing)
    const dx = x1 - e.x, dy = y1 - e.y, l = hyp(dx, dy), n = Math.ceil(l / 0.1); let x = e.x, y = e.y;
    const f0 = m.fl | 0, z0 = zq(m);
    for (let i = 0; i < n; i++) { if (stepBody(q, dx / n, dy / n) || (W && ((e.fl | 0) !== f0 || Math.abs(zq(e) - z0) > 11 || !W.canStand(e.x, e.y, f0, pad ? m.r : 0.36)))) break; x = e.x; y = e.y; }   /* (and on the floor of the cast, within the height at which its blow counts: level) */
    return [x, y];
  }

  /* how far of d tiles a blow may shove the pet: only over ground a beast would walk (the engine lets the pet itself drop from any ledge), so never over an edge */
  function shove(a, d) {
    if (!W || !W.engine) return d; const q = { x: me.x, y: me.y, r: me.r, mv: 0, fl: me.fl | 0, afq: me.afq }, n = Math.ceil(d / 0.1), ca = Math.cos(a) * d / n, sa = Math.sin(a) * d / n; let k = 0;
    while (k < n && !W.engine.move(q, ca, sa, 0)) k++; return k < n ? Math.max(0, d * k / n - 0.15) : d;
  }

  /* ---------- a body ---------- */
  function spawn(A, at) {
    if (!A || !A.id) return null; const had = bodies.get(A.id); if (had) return had.m;
    if (bodies.size >= 2) return null;                                         // two bodies at most (a clash); the third stays an actor
    const spec = AF_BOSS.of(A.sp); if (!spec || !X.makeBoss) return null;
    const h = A.free ? null : H(), row = (h && h.actor && h.actor(A.id)) || A, lv = (row.fx && row.fx.lv) || AF_BOSS.level(partyL()), st = AF_BOSS.stats(lv, gear());
    const kind = { id: 'af' + spec.id, name: spec.data.name, hp: 1300, r: spec.r, spd: spec.speed || 3, color: spec.col.body, glow: spec.col.bar, dmg: st.dmg };
    const Fl = typeof floorDef === 'function' && AF.game && AF.game.floorOf ? floorDef(AF.game.floorOf(lv)) : null;
    const m = X.makeBoss(kind, { lesser: true, F: Fl, name: spec.data.name }); if (!m) return null;
    const p = at || (h && h.pos ? h.pos(A.id) : null) || { x: me.x + 6, y: me.y, z: null };
    m.r = spec.r; m.dmg = st.dmg; m.xp = 30 + 8 * lv; m.maxhp = row.hpMax > 0 ? row.hpMax : st.hp; m.hp = row.hp > 0 ? Math.min(row.hp, m.maxhp) : m.maxhp;
    m.act = 'move'; m.landed = true; m.aggro = false; m.home = null; m.mv = 0; m.a = p.a || 0; m.af = { kind: 'boss', actor: A.id, sp: spec.sp, fl: p.fl | 0, z: p.z };
    m.ownBar = () => {};                                                         // (the engine's own strip stands aside: both bars are drawn here)
    if (W && W.place) W.place(m, p.x, p.y, p.z == null ? undefined : p.z); else { m.x = p.x; m.y = p.y; }
    const b = { id: A.id, sp: spec.sp, spec, m, lv, dmg: st.dmg, hpSeen: m.hp, stunSeen: 0, by: '', free: !!A.free, hold: !!A.hold, late: null, aggro: false, lostT: 0, contactT: 0, home: null, flee: null, clash: null, exposed: 0, stagT: 0, fled: false, resist: {}, flex: -9, pose: { k: 'idle', ix: -1, u: 0, side: 1 }, born: g.t, moved: 0, lx: m.x, ly: m.y, show: m.hp / m.maxhp, own: {} };
    b.R = AF_BOSS.runner(spec, m, envOf(b)); homeOf(b, row);
    if (spec.spawn) spec.spawn(b);
    bodies.set(A.id, b); if (X.mons) X.mons.push(m);
    return m;
  }
  function homeOf(b, A) { const d = A && (A.at || A.to || A.d), p = d ? AF.pad(d, 'M') : null; b.home = p ? { x: p.x, y: p.y, d } : b.home || { x: b.m.x, y: b.m.y, d: 0 }; }
  function despawn(id) {
    const b = bodies.get(id); if (!b) return false;
    b.R.retire(); bodies.delete(id); if (CL && (CL.a === id || CL.b === id) && !bodies.size) CL = null;
    if (!b.m.dead) b.m.dead = true; b.m.afGone = true; gone.push(b.m);
    return true;
  }
  /* a stagger: visible, and it costs the boss a wind-up. A trap's mechanism staggers once, then is resisted for 20 s */
  function stagger(b, s, by, type) {
    if (by === 'trap' && type) { if ((b.resist[type] || 0) > g.t) return false; b.resist[type] = g.t + C.RESIST_S; }
    s = (s || C.STAGGER_S) * (b.spec.soft && b.spec.soft(b.R.c) ? 2 : 1);                    // (a body that lies open staggers twice as long)
    b.R.stagger(s); b.stagT = g.t + s;
    call('text', b.m.x, b.m.y - b.m.r - 0.6, 'Staggered', '#FFE9A0', 13);
    if (by !== 'rival') AF.emit('af:boss:stagger', { id: b.id, by: by || 'player', type: type || null });
    return true;
  }

  /* ---------- the engine's hooks ---------- */
  /* (H6) a body's frame, in place of the engine's boss script */
  function bossTick(m, dt) {
    const b = m.af && bodies.get(m.af.actor); if (!b || m.dead) return;
    const h = b.free ? null : H(); let A = h && h.actor ? h.actor(b.id) : null;
    /* what it lost since the last frame is the player's (or a trap's) real damage: the director is told, then mirrored */
    const lost = b.hpSeen - m.hp;
    if (lost > 0.01) { if (h) AF.emit('af:boss:hit', { id: b.id, dmg: lost, by: 'player', hp: Math.max(0, m.hp) }); else if (!b.fled && m.hp < 0.65 * m.maxhp) b.fled = true; if (!b.snap) snap(b); }
    if (h) { A = h.actor(b.id); if (!A) { despawn(b.id); return; } m.hp = A.hp; m.maxhp = A.hpMax; }
    b.hpSeen = m.hp;
    if (m.stun > b.stunSeen + 0.05) stagger(b, Math.max(C.STAGGER_S, m.stun), 'player'); b.stunSeen = m.stun;
    if (m.freeze > 0 || m.stun > 0 || g.stopT > 0 || g.cineT > 0) { b.pose.k = 'stun'; return; }
    if (b.spec.frame) b.spec.frame(b, dt);
    const st = A ? A.state : 'engaged', onRoad = !!(A && A.route), pose = b.pose;
    b.moved = hyp(m.x - b.lx, m.y - b.ly); b.lx = m.x; b.ly = m.y;
    if (onRoad) return road(b, A, dt);
    if (Wm && Wm.veiled(b, g)) { if (b.R.c) b.R.retire(); b.aggro = m.aggro = false; b.pose.k = 'idle'; return; }      // (30g95: its model is not there yet: unseen in its dust it does nothing)
    if (b.flee) { b.flee = null; b.R.reset(); homeOf(b, A); }                 // arrived: the arena it fled to is its ground now
    if (st === 'clashing' && (b.clash || joinClash(b))) return clashTick(b, A, dt);
    if (b.clash && st !== 'clashing') b.clash = null;
    if (g.t < b.exposed) { pose.k = 'exposed'; pose.u = 1 - (b.exposed - g.t) / C.EXPOSE_S; m.aggro = true; return; }
    if (!b.home || (A && b.home.d !== (A.at || A.d))) homeOf(b, A);
    /* aggro: on its floor, in sight, inside 18 m; held to 32 m; a camp is out of bounds */
    const d = hyp(me.x - m.x, me.y - m.y), safe = me.dead || inCamp(me.x, me.y), can = !safe && d < C.AGGRO && sameLevel(m, me) && sight(m, me);
    if (b.hold) b.aggro = false; else if (can) { b.aggro = true; b.lostT = 0; } else if (b.aggro) { b.lostT += dt; if (safe || d > C.KEEP || b.lostT > C.LOSE_S) { b.aggro = false; b.R.retire(); } }
    m.aggro = b.aggro;
    if (b.aggro) { b.contactT -= dt; if (b.contactT <= 0) { b.contactT = 0.5; if (h && h.contact) h.contact(b.id); } }
    const x0 = m.x, y0 = m.y; b.R.tick(dt, b.aggro && !b.hold ? me : null);
    if (!b.aggro && !b.R.c && !b.hold) wander(b, dt);
    poseOf(b, hyp(m.x - x0, m.y - y0) > 0.002);
  }
  function snap(b) { b.snap = true; const h = H(), A = actor(b.id); if (h && h.status && A && !(A.fx && A.fx.lv)) h.status(b.id, Object.assign({}, A.fx, { lv: b.lv })); }
  function poseOf(b, moving) {
    const R = b.R, c = R.c, p = b.pose;
    if (g.t < b.stagT) { p.k = 'stagger'; return; }
    if (c) { p.ix = c.ix; p.side = c.side; if (c.ph === 0) { p.k = 'tell'; p.u = clamp(c.t / c.M.w, 0, 1); } else if (c.ph === 1) { p.k = 'strike'; p.u = clamp((c.t - c.M.w) / c.M.a, 0, 1); } else { p.k = c.extra > 0 ? 'stun' : 'recover'; p.u = 0; } return; }
    p.k = moving ? 'walk' : 'idle'; p.ix = -1;
  }
  /* calm in its arena: a slow amble round the centre */
  function wander(b, dt) {
    const m = b.m, o = b.own; if (!b.home) return;
    if (!o.wt || g.t > o.wt) { const a = Math.random() * TAU, r = 1 + Math.random() * 4; o.wx = b.home.x + Math.cos(a) * r; o.wy = b.home.y + Math.sin(a) * r; o.wt = g.t + 4 + Math.random() * 5; }
    const dx = o.wx - m.x, dy = o.wy - m.y, d = hyp(dx, dy); if (d < 0.4) return;
    const want = Math.atan2(dy, dx), da = angd(want, m.a), mt = 1.6 * dt; m.a += clamp(da, -mt, mt);
    if (Math.abs(da) < 0.6) { const v = (b.spec.speed || 3) * 0.3 * dt; if (stepBody(b, Math.cos(m.a) * v, Math.sin(m.a) * v)) o.wt = 0; }
  }
  /* on the director's road (a flight, a yield, a calm move): the retreat call first, then the run, at hunt.pos(id). Hittable
     all the way; nothing heals; no cast is made and none is left behind */
  function road(b, A, dt) {
    const m = b.m, h = H(), p = h.pos(b.id), pose = b.pose; if (!p) return;
    if (b.R.c) b.R.retire(); b.aggro = false; m.aggro = A.state !== 'incoming'; b.clash = null;
    if (p.pause === 'call') {
      const f = b.flee || (b.flee = { t: g.t, gx: p.x, gy: p.y });
      if (g.t - f.t < 0.5) { pose.k = 'stagger'; return; }
      const ga = Math.atan2(f.gy - m.y, f.gx - m.x), da = angd(ga, m.a), mt = 5 * dt; m.a += clamp(da, -mt, mt);
      pose.k = 'call'; pose.u = ((g.t - f.t) % 0.5) / 0.5; return;
    }
    const dx = p.x - m.x, dy = p.y - m.y, d = hyp(dx, dy), calm = A.state === 'incoming' && !(A.route && b.flee);
    if (d > 0.02) { const v = Math.min(d, Math.max(C.FLEE_V * (calm ? 0.55 : 1) * (d > 1 ? 1.6 : 1.05), d * 2) * dt); m.x += dx / d * v; m.y += dy / d * v; if (d > 0.2) { const da = angd(Math.atan2(dy, dx), m.a), mt = 7 * dt; m.a += clamp(da, -mt, mt); } }
    if (W && W.place) { W.place(m, m.x, m.y, p.z); m.af.fl = m.fl | 0; }
    m.z = p.gait === 'air' ? 0.5 : 0;
    pose.k = p.pause ? 'idle' : 'run'; pose.u = p.pause === 'drink' ? 1 : 0; b.gait = p.gait; b.pause = p.pause;
    if (h.arrived && A.len && A.prog >= A.len - 0.5 && d < 0.6) h.arrived(b.id);
  }
  /* the clash: 1.5 s of threat face to face, then the director's schedule of real moves; back to its station between them */
  function clashTick(b, A, dt) {
    const m = b.m, k = b.clash, ob = bodies.get(k.other), pose = b.pose, R = b.R;
    b.aggro = false; m.aggro = true;
    const om = ob ? ob.m : null, fx2 = om ? om.x : CL ? CL.x : m.x + 1, fy2 = om ? om.y : CL ? CL.y : m.y;
    if (k.cast && (!R.c || R.c.ph === 2)) {                                                          // an ordered cast: a short step into its range, then the wind-up
      const mv = b.spec.moves[k.cast.ix], d = hyp(fx2 - m.x, fy2 - m.y) / S, late = g.t - k.cast.t > C.PREP_S;
      const da = angd(Math.atan2(fy2 - m.y, fx2 - m.x), m.a), mt = 8 * dt; m.a += clamp(da, -mt, mt);
      if (!om || om.dead) { k.cast = null; return; }
      if (d > mv.range[1] * 0.85 && !late) { const v = 7 * dt; stepFree(b, Math.cos(m.a) * v, Math.sin(m.a) * v); pose.k = 'walk'; return; }
      const c = R.cast(k.cast.ix, om, { key: k.cast.key }); k.cast = null; if (!c) { const h = H(); if (h && h.exchange) h.exchange(k.castKey, { landed: false }); }
    }
    if (R.c) { const x0 = m.x, y0 = m.y; R.tick(dt, null); poseOf(b, hyp(m.x - x0, m.y - y0) > 0.002);
      const c = R.c; if (c && c.key && !c.reported) { const h = H(); if (h && h.now && h.now() - k.castAt > (Math.min(1.9, c.M.w) + C.GRACE_S) * 1000) { c.reported = true; h.exchange(c.key, { landed: false }); } }
      return; }
    if (g.t < R.stun) { poseOf(b, false); return; }
    const dx = k.sx - m.x, dy = k.sy - m.y, d = hyp(dx, dy);
    if (d > 0.3) { const v = Math.min(d, 6 * dt); stepFree(b, dx / d * v, dy / d * v); }
    const da = angd(Math.atan2(fy2 - m.y, fx2 - m.x), m.a), mt = 6 * dt; m.a += clamp(da, -mt, mt);
    const kc = H() && H().clash ? H().clash() : null;
    if (kc && kc.phase === 'display') { pose.k = 'threat'; pose.u = (g.t * 1.4) % 1; } else { pose.k = d > 0.3 ? 'walk' : 'idle'; }
  }
  const stepFree = (b, dx, dy) => { if (X.moveEnt) X.moveEnt(b.m, dx, dy, 0); else { b.m.x += dx; b.m.y += dy; } };
  /* (H6) a body died in the engine: the director is told the blow (lethal hits resolve first there), pays once, and asks
     for the body to go. The engine's own lesser-boss drops and banner are skipped (true) */
  function onKill(m, big, how) {
    if (!m.af || m.af.kind !== 'boss') return false;
    const b = bodies.get(m.af.actor); if (!b || m.afGone) return true;
    const h = H(), A = actor(b.id), sp = D.bosses[b.sp];
    b.R.retire();
    call('boom', m.x, m.y, 2.6, b.spec.col.bar, '#FFFFFF', { n: 30, shake: 10 }); call('hitstop', 0.08); call('banner', sp.name.toUpperCase() + ' FALLS', sp.trophy, b.spec.col.bar, 2);
    if (X.gainXP) try { X.gainXP(m.xp, m.x, m.y); } catch (e) {}
    if (h && A) AF.emit('af:boss:hit', { id: b.id, dmg: Math.max(A.hp, b.hpSeen, 1), by: 'player', hp: 0, lethal: true });
    AF.emit('af:boss:dead', { id: b.id, sp: b.sp, by: 'player', x: m.x, y: m.y, fl: m.fl | 0, trophy: sp.trophy, trail: sp.trail, xp: m.xp, xpPaid: true });
    despawn(b.id);
    return true;
  }

  /* the contest's ground, from the director: the lane, the two stations. A body made after the contest began joins it the same way */
  function clashSetup() { const h = H(), k = h && h.clash ? h.clash() : null; if (!k) { CL = null; return null; } if (CL && CL.id === k.id) return CL; const M = AF.pad(k.d, 'M'), z = AF.district(k.d); if (!M) return null;
    const ux = Math.cos(k.safeLane), uy = Math.sin(k.safeLane); CL = { id: k.id, d: k.d, a: k.a, b: k.b, x: M.x, y: M.y, ux, uy, len: (z ? z.arenaR : 10.5) + 4 }; return CL; }
  function joinClash(b) { const L = clashSetup(); if (!L || (L.a !== b.id && L.b !== b.id)) return false; const s = L.a === b.id ? 1 : -1; b.R.retire(); b.flee = null; b.exposed = 0; b.aggro = false;
    b.clash = { other: s > 0 ? L.b : L.a, sx: L.x - L.uy * C.STATION * s, sy: L.y + L.ux * C.STATION * s, cast: null, castAt: 0, castKey: '' }; b.home = { x: L.x, y: L.y, d: L.d }; return true; }

  /* ---------- the director's events ---------- */
  function listen() {
    AF.on('af:hunt:flee', e => { const b = e && bodies.get(e.id); if (!b) return; b.R.retire(); b.fled = true; const gp = e.gate && e.from ? AF.pad(e.from, e.gate) : null, to = AF.pad(e.to, 'M');
      b.flee = { t: g.t, gx: gp ? gp.x : to ? to.x : b.m.x, gy: gp ? gp.y : to ? to.y : b.m.y }; b.stagT = g.t + 0.5; b.aggro = false;
      });
    /* (AF-int: W2's traps say whom they struck; the first of a mechanism staggers, then both sides hold the same 20 s of resistance) */
    AF.on('af:trap:hit', e => { if (!e || e.victim !== 'boss' || !(e.stagger > 0)) return; const b = bodies.get(e.actor); if (b && !b.m.dead) stagger(b, e.stagger, 'trap', e.type); });
    AF.on('af:hunt:clash:start', e => { if (!e) return; clashSetup(); for (const id of [e.id, e.other]) { const b = bodies.get(id); if (b) joinClash(b); } });
    AF.on('af:hunt:clash:end', e => { if (!e) return; for (const id of [e.winner, e.loser, e.dead]) { const b = id && bodies.get(id); if (b) { b.R.retire(); b.clash = null; b.R.reset(); if (id === e.winner) b.exposed = g.t + C.EXPOSE_S; } } CL = null; });
    AF.on('af:hunt:enter', e => { const b = e && bodies.get(e.id); if (b) { b.flee = null; b.R.reset(); b.home = null; } });
  }

  /* ---------- drawing ---------- */
  const font = (px, w) => `${w || 800} ${px}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`;
  function pathShape(c, s, T) {
    c.beginPath();
    if (s.k === 2) { s.pts.forEach((p, i) => c[i ? 'lineTo' : 'moveTo'](X.sx(p[0]), X.sy(p[1]))); c.closePath(); return; }
    if (s.k === 0) { const ca = Math.cos(s.a), sa = Math.sin(s.a), hw = s.w / 2, X0 = X.sx(s.x), Y0 = X.sy(s.y); c.moveTo(X0 - sa * -hw * T, Y0 + ca * -hw * T); c.lineTo(X0 + (ca * s.len + sa * hw) * T, Y0 + (sa * s.len - ca * hw) * T); c.lineTo(X0 + (ca * s.len - sa * hw) * T, Y0 + (sa * s.len + ca * hw) * T); c.lineTo(X0 - sa * hw * T, Y0 + ca * hw * T); c.closePath(); return; }
    const X0 = X.sx(s.x), Y0 = X.sy(s.y); let a0 = s.a - s.h, a1 = s.a + s.h; if (s.h >= PI) { a0 = 0; a1 = TAU; } if (s.gh > 0) { a0 = s.ga + s.gh; a1 = s.ga - s.gh + TAU; }
    if (a1 - a0 >= TAU - 1e-6) { c.arc(X0, Y0, Math.max(0.01, s.r1 * T), 0, TAU); c.closePath(); if (s.r0 > 0.01) { c.moveTo(X0 + s.r0 * T, Y0); c.arc(X0, Y0, s.r0 * T, TAU, 0, true); c.closePath(); } return; }   /* (a whole ring: two circles, no seam) */
    c.arc(X0, Y0, Math.max(0.01, s.r1 * T), a0, a1); if (s.r0 > 0.01) c.arc(X0, Y0, s.r0 * T, a1, a0, true); else if (a1 - a0 < TAU - 1e-6) c.lineTo(X0, Y0); c.closePath();
  }
  const each = (sh, fn) => { if (!sh) return; if (Array.isArray(sh)) sh.forEach(fn); else fn(sh); };
  /* the telegraphs: every sub-hit's swept volume from the first moment of the wind-up (hatched, with a white broken edge: read
     without colour), filling as its moment comes; the live volume solid while it strikes. What is drawn is what is tested */
  /* (AF-int: the game's own rule, v621: every monster's and boss's attack area is TELL_RED, never its element's colour (a beast's ochre was lost
     on the strand's sand). FA-warn: no rim and no dashes, a soft red shape: AF.redArea) */
  function drawGround(c) {
    if (!bodies.size) return; const T = X.Tz();
    for (const b of bodies.values()) { const cs = b.R.c; if (!cs || !cs.subs) continue; const ta = cs.t - cs.M.w;
      c.save(); c.lineJoin = 'round';
      for (const sub of cs.subs) {
        const due = cs.M.w + sub.t0, u = clamp(cs.t / Math.max(0.05, due), 0, 1), live = cs.ph === 1 && ta >= sub.t0 && ta <= sub.t1, over = ta > sub.t1;
        if (over) continue;
        each(sub.sw, s => AF.redArea(c, () => pathShape(c, s, T), T, u));
        if (live) each(sub.s ? sub.s(sub.t1 > sub.t0 ? clamp((ta - sub.t0) / (sub.t1 - sub.t0), 0, 1) : 1) : sub.sw, s => AF.redArea(c, () => pathShape(c, s, T), T, 1, true));
        if (sub.label && !live) each(sub.sw, s => { const lx = s.k === 0 ? s.x + Math.cos(s.a) * s.len * 0.6 : s.x + Math.cos(s.a) * (s.r0 + s.r1) * 0.5, ly = s.k === 0 ? s.y + Math.sin(s.a) * s.len * 0.6 : s.y + Math.sin(s.a) * (s.r0 + s.r1) * 0.5; c.globalAlpha = 0.95; c.font = font(Math.max(11, T * 0.42), 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(sub.label, X.sx(lx), X.sy(ly)); c.fillStyle = '#FFFFFF'; c.fillText(sub.label, X.sx(lx), X.sy(ly)); });
      }
      if (cs.mv.mark) cs.mv.mark(c, cs, { T, sx: X.sx, sy: X.sy, t: g.t });
      c.restore(); }
    if (CL) { const T2 = T, x0 = CL.x + CL.ux * C.LANE_R0, y0 = CL.y + CL.uy * C.LANE_R0, s = AF_BOSS.lane(x0, y0, Math.atan2(CL.uy, CL.ux), CL.len - C.LANE_R0, C.LANE_W);
      c.save(); pathShape(c, s, T2); c.globalAlpha = 0.5; c.fillStyle = '#F4F1E4'; c.fill(); c.globalAlpha = 1; c.lineWidth = 2.5; c.strokeStyle = '#FFFFFF'; c.stroke();
      c.strokeStyle = '#2E5E3A'; c.lineWidth = 2; for (let d = 0.6; d < s.len; d += 1.1) { const px = x0 + CL.ux * d, py = y0 + CL.uy * d, w = 0.5; c.beginPath(); c.moveTo(X.sx(px - CL.uy * w - CL.ux * 0.3), X.sy(py + CL.ux * w - CL.uy * 0.3)); c.lineTo(X.sx(px + CL.ux * 0.2), X.sy(py + CL.uy * 0.2)); c.lineTo(X.sx(px + CL.uy * w - CL.ux * 0.3), X.sy(py - CL.ux * w - CL.uy * 0.3)); c.stroke(); }
      c.font = font(Math.max(11, T2 * 0.4), 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#1F4A2B'; c.fillText('SAFE', X.sx(x0 + CL.ux * 1.2), X.sy(y0 + CL.uy * 1.2)); c.restore(); }
  }
  /* where the health strips stand, and who has one */
  const hudAt = () => { const Wd = X.W(), bw = Math.min(150, Wd * 0.38), P = typeof hudBarPos === 'function' ? hudBarPos(Wd, bw) : { x: Wd - 12 - bw, y: 112 }; return { x: P.x, y: P.y, bw }; }, onHud = b => hyp(b.m.x - me.x, b.m.y - me.y) <= 22 || b.aggro || !!b.clash;
  /* (H6) the body, in the engine's depth order */
  function drawBoss(c, m, X0, Y0, r) {
    const b = m.af && bodies.get(m.af.actor); if (!b) return false; const T = X.Tz(); if (Wm && Wm.veiled(b, g)) { m.ownShade = true; Wm.veil(c, b, { X: X0, Y: Y0, T }, g); return true; }
    c.save(); if (m.flash > 0) c.globalAlpha = 0.75;
    try { b.spec.draw(c, b, { X: X0, Y: Y0, T, t: g.t, pose: b.pose }); } catch (e) { c.fillStyle = b.spec.col.body; c.beginPath(); c.arc(X0, Y0, r, 0, TAU); c.fill(); }
    c.restore();
    /* what it is doing, in words and shape: the move's name and tell with a wind-up gauge; a stagger, the retreat call, the threat */
    const p = b.pose, cs = b.R.c; let yT = Y0 - (m.r + 0.9 + (m.ownShade ? 1.2 : 0) /* FA: the living model stands taller than the plain one: the words clear its back */ + 1.1 * Math.max(0, -Math.sin(m.a))) * T; let label = '', sub = '';
    if (cs && cs.ph === 0) { label = cs.M.name.toUpperCase(); sub = cs.mv.tell || ''; }
    else if (p.k === 'stagger') label = 'STAGGERED'; else if (p.k === 'stun') label = 'STUNNED'; else if (p.k === 'call') { label = 'RETREAT CALL'; sub = 'It turns for its gate'; } else if (p.k === 'threat') label = 'THREAT'; else if (p.k === 'exposed') { label = 'EXPOSED'; sub = 'Winded: strike now'; } else if (p.k === 'run') label = '';
    if (label) { c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
      /* FA: where the words would lie on the health strips (or the map and the goals above them) they go to the other side of the beast, and stay there until these words are over */
      if (b.wordsOf !== label) { b.wordsOf = label; b.wordsUnder = false; }
      if (!b.wordsUnder) { c.font = font(Math.max(9, T * 0.24), 700); let hw = Math.max(T * 0.8, sub ? c.measureText(sub).width / 2 : 0); c.font = font(Math.max(11, T * 0.34), 900); hw = Math.max(hw, c.measureText(label).width / 2) + 6; let rows = 0; for (const q of bodies.values()) if (onHud(q)) rows++; const P0 = hudAt(); b.wordsUnder = rows > 0 && X0 + hw > P0.x && X0 - hw < P0.x + P0.bw && yT - T * 0.42 < P0.y + (rows - 1) * 30 + 16; }
      if (b.wordsUnder) yT = Y0 + (m.r + 0.9 + 1.1 * Math.max(0, Math.sin(m.a))) * T;
      c.font = font(Math.max(11, T * 0.34), 900); c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.72)'; c.strokeText(label, X0, yT); c.fillStyle = '#FFFFFF'; c.fillText(label, X0, yT);
      if (sub) { c.font = font(Math.max(9, T * 0.24), 700); c.strokeText(sub, X0, yT + T * 0.36); c.fillStyle = '#FFE9A0'; c.fillText(sub, X0, yT + T * 0.36); }
      if (cs && cs.ph === 0) { const w = T * 1.6, u = clamp(cs.t / cs.M.w, 0, 1); c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(X0 - w / 2 - 1, yT - T * 0.42, w + 2, 6); c.fillStyle = '#FFFFFF'; c.fillRect(X0 - w / 2, yT - T * 0.42 + 1, w * u, 4); }
      if (p.k === 'call' || p.k === 'threat') { for (let w = 0; w < 3; w++) { const q = (p.u + w / 3) % 1; c.globalAlpha = 0.95 * (1 - q); c.strokeStyle = '#FFFFFF'; c.lineWidth = 3.5; c.beginPath(); c.arc(X0 + Math.cos(m.a) * m.r * T, Y0 + Math.sin(m.a) * m.r * T, T * (0.5 + 1.9 * q), m.a - 0.8, m.a + 0.8); c.stroke(); } }
      c.restore(); }
    return true;
  }
  /* the bars: one a body (two in a clash), name, health, the two flight gates (a notch each, hollow once spent), its state in words */
  function drawHud(c) {
    if (!bodies.size) return; const P0 = hudAt(), bw = P0.bw; let i = 0;
    for (const b of bodies.values()) { const m = b.m, A = actor(b.id); if (!onHud(b)) continue;
      const x = P0.x, y = P0.y + i * 30, f = clamp(m.hp / m.maxhp, 0, 1), st = A ? A.state : ''; i++; b.show += (f - b.show) * 0.06;
      c.save(); c.globalAlpha = 0.94; c.font = font(8.5, 900); c.textAlign = 'left'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.7)'; c.lineJoin = 'round';
      const tag = b.clash ? ' · CLASH' : st === 'fleeing' ? ' · FLEEING' : st === 'yielding' ? ' · YIELDS' : g.t < b.exposed ? ' · EXPOSED' : '', label = b.spec.data.name.toUpperCase() + tag;
      c.strokeText(label, x, y); c.fillStyle = '#FFFFFF'; c.fillText(label, x, y);
      c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - 1, y + 6, bw + 2, 8);
      if (b.show > f) { c.fillStyle = 'rgba(255,255,255,.7)'; c.fillRect(x, y + 7, bw * b.show, 6); }
      const gr = c.createLinearGradient(x, 0, x + bw, 0); gr.addColorStop(0, '#E8E2CF'); gr.addColorStop(1, b.spec.col.bar); c.fillStyle = gr; c.fillRect(x, y + 7, bw * f, 6);
      [0.65, 0.3].forEach((th, k) => { const used = A ? A.used.includes(Math.round(th * 100)) : false, gx = x + bw * th; c.fillStyle = used ? 'rgba(255,255,255,.35)' : '#FFFFFF'; c.beginPath(); c.moveTo(gx - 3, y + 5); c.lineTo(gx + 3, y + 5); c.lineTo(gx, y + 10); c.closePath(); c.fill(); c.fillStyle = 'rgba(0,0,0,.6)'; c.fillRect(gx - 0.5, y + 7, 1, 6); });
      c.font = font(9, 900); c.textAlign = 'right'; const pct = Math.ceil(f * 100) + '%'; c.strokeText(pct, x + bw, y); c.fillStyle = '#FFFFFF'; c.fillText(pct, x + bw, y);
      c.restore(); }
  }

  const self = {
    C,
    /* ---- 5.3 / W5: what the director and the others ask ---- */
    stats: Lq => AF_BOSS.stats(made.pop && made.pop.level ? Lq : Math.max(+Lq || 1, AF_BOSS.level(FL())), gear()), gear,   // (no population module yet: the director asks with level 1; the forest's own level stands in)
    level: () => AF_BOSS.level(partyL()),
    spawn, despawn,
    body: id => { const b = bodies.get(id); return b ? b.m : null; },
    info: id => bodies.get(id) || null,
    bodies: () => Array.from(bodies.values()),
    busy: id => { const b = bodies.get(id); return !!(b && b.R.busy()); },
    /* (tests, the developer's panel) order a move at the pet */
    cast: (id, ix, tgt) => { const b = bodies.get(id); if (!b) return false; return !!b.R.cast(ix, tgt || me, null); },
    retire: id => { const b = bodies.get(id); if (b) b.R.retire(); },
    /* (tests, the developer's panel) a body that stands and casts only what it is told: spawn({ id, sp, free: true, hold: true }, at) is one the director knows nothing of */
    hold: (id, on) => { const b = bodies.get(id); if (b) { b.hold = !!on; if (on) b.R.retire(); } },
    stagger: (id, s, o) => { const b = bodies.get(id); return b ? stagger(b, s, (o && o.by) || 'player', o && o.type) : false; },
    resists: (id, type) => { const b = bodies.get(id); return !!(b && (b.resist[type] || 0) > g.t); },
    /* a clash exchange the director hands over: true only if this body will cast it and report the outcome (hunt.exchange) */
    rival: (att, vic, mv, key) => { const b = bodies.get(att), ob = bodies.get(vic); if (!b || !ob || !b.clash || b.m.dead || ob.m.dead || g.t < b.R.stun || b.clash.cast) return false; { const c = b.R.c; if (c && (c.ph === 0 || (c.ph === 1 && c.M.w + c.M.a - c.t > C.PREP_S))) return false; }   /* (the last moments of its answer to the exchange before: the order waits for them) */ const h = H(); b.clash.cast = { ix: mv, key, t: g.t }; b.clash.castAt = h && h.now ? h.now() : 0; b.clash.castKey = key; return true; },
    /* which of the candidates it would rather cast at its rival: in range from where it stands, off cooldown, not the last one */
    pick: (id, q) => { const b = bodies.get(id), ob = q && bodies.get(q.rival); if (!b || !q || !q.cands || !q.cands.length) return -1; const d = ob ? hyp(ob.m.x - b.m.x, ob.m.y - b.m.y) / S : C.STATION * 2 / S; let best = -1, bs = -1e9;
      for (const ix of q.cands) { const m = b.spec.moves[ix], s = (d >= m.range[0] && d <= m.range[1] ? 4 : 0) + (g.t >= b.R.cd[ix] ? 2 : 0) + (ix !== b.R.last ? 1 : 0) - ix * 0.01; if (s > bs) { bs = s; best = ix; } } return best; },
    /* (AF-int) the blows every cast in hand has still to strike, on the pet's own level: what the traps count */
    hazards() { const out = []; for (const b of bodies.values()) { const c = b.R.c; if (!c || !c.subs || c.ph > 1 || !sameLevel(b.m, me)) continue; const ta = c.t - c.M.w; for (const q of b.R.blowsOf(c.subs.filter(s => ta <= s.t1))) out.push(q); } return out; },
    safeLane: () => (CL ? { x: CL.x, y: CL.y, a: Math.atan2(CL.uy, CL.ux), r0: C.LANE_R0, len: CL.len, w: C.LANE_W } : null),
    inLane,
    /* ---- the stage ---- */
    engine: { boss: bossTick, drawBoss, onKill },
    start() {
      listen();
      /* the engine asks one onKill of the stage; if another module's came first in AF.ORDER, a boss body is still answered here */
      try { const L = AF.game && AF.game.live && AF.game.live(), FRm = L && L.FR; if (FRm && FRm.cam) { const cam0 = FRm.cam; FRm.cam = () => cam0() || self.cam(); }      // (the composer asks hunt, traverse and world for a camera; after them, the fight's)
        if (FRm && FRm.onKill !== onKill) { const prev = FRm.onKill; FRm.onKill = (m, big, how) => (m.af && m.af.kind === 'boss' ? onKill(m, big, how) : prev ? prev(m, big, how) : false); } } catch (e) {}
    },
    update() { if (Wm) Wm.tick(X, made, Array.from(bodies.values())); while (gone.length) { const m = gone.pop(), i = X.mons ? X.mons.indexOf(m) : -1; if (i >= 0) X.mons.splice(i, 1); } },
    drawGround, drawHud,
    /* the frame of a fight. A phone sees 8 tiles across and the shapes run to 9: the view eases back while a boss near the pet is awake,
       leans a third of the way towards it, and in a contest holds both bodies and the lane. Any other module's camera goes first */
    cam() { if (me.dead || me.ride || !bodies.size) return null; const Wd = X.W() / (X.TS ? X.TS() : 47), Hh = X.H() / (X.TS ? X.TS() : 47);
      /* (AF-int: the contest's frame holds on after it, on the pet and the winner, while he stands exposed: he was off the screen, seen from the safe lane, just when he may be struck) */
      let won = null; if (!CL) for (const b of bodies.values()) if (g.t < b.exposed && hyp(b.m.x - me.x, b.m.y - me.y) < 13) won = b;
      if (won || (CL && hyp(me.x - CL.x, me.y - CL.y) < 16)) { let x0 = me.x, x1 = me.x, y0 = me.y, y1 = me.y; for (const b of bodies.values()) if (b.clash || b === won) { x0 = Math.min(x0, b.m.x - 1.5); x1 = Math.max(x1, b.m.x + 1.5); y0 = Math.min(y0, b.m.y - 2); y1 = Math.max(y1, b.m.y + 2); }
        if (me.x >= x1 - 1.5) x1 = me.x + 2.6;   /* (AF-int: the pet at the frame's right: clear of Jump, Dodge and the Ultimate) */
        return { x: (x0 + x1) / 2, y: (y0 + y1) / 2, k: 1, zoom: clamp(Math.min(Wd / (x1 - x0 + 2), Hh / (y1 - y0 + 7)), 0.55, 0.86) }; }
      let q = null, bd = 13; for (const b of bodies.values()) { const d = hyp(b.m.x - me.x, b.m.y - me.y); if ((b.aggro || b.R.c || b.flee || g.t < b.exposed) && d < bd) { bd = d; q = b; } }
      return q ? { x: me.x + (q.m.x - me.x) * 0.34, y: me.y + (q.m.y - me.y) * 0.34, k: 1, zoom: Wd < 12 ? 0.7 : 0.82 } : null; },
    destroy() { for (const id of Array.from(bodies.keys())) despawn(id); self.update(); if (Wm) Wm.stop(); CL = null; },
    _dbg: { bodies, get lane() { return CL; }, stepBody },
  };
  return self;
});
