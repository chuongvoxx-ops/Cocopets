/* ---------- BEL_GUARDS: five beasts of the Ancient Forest at the Belfry's gates (v639 HD guards; v642 HD: the hall's and the lift's) ----------
   The user: "Just use 3 of the mini bosses from ancient forest for the mini bosses in belfry ... Adjust the hp and damage of it accordingly to the
   level recommended here." The giant evil Cocopets at the three gates give their places to
       church   the Drowned Lower Church      Gloomfin   -> Nacrecoil
       foundry  the Bell Foundry Undercroft   Clangrot   -> the Hollow Cantor
       storm    the Storm Galleries           Squallmaw  -> Orivane
       hall     the Hall of Three Tides       Brinefang  -> Sirocca   (she comes out as the doorway rises)
       cistern  the Clapper Counterweights    Knellmaw   -> Raku      (at the lift)
   ONE LINE A GUARD: BEASTS below; take one away and the old one is back. `zone`: its hall where the stage is one big grid of its own (world tiles); `dir`: which way
   the gate looks, if not south.
   WHAT STAYS THE OLD GUARD'S (20zz9, 20n placeGuard): its body in the engine (a lesser boss), its health and its blow's unit, its post, asleep and waking,
   its way home, the seal on the gate, the plate over its head, its fall and all that follows from it. The beast takes over what it DOES (AF_BOSS's move
   runner with the beast's own six moves) and how it LOOKS (its model, its effects, its warning sounds). No flight, no clash, no trophy.
   THE ADAPTER   run(o) gives a runner its env from the stage's X:
       scale     the runner lives in the beast's own space, k tiles of the stage to one of its own: in a hall too small for it (a short side under FULL
                 tiles) body, reach, warnings and effects shrink together, to SMALL at the least
       ground    a cast sees the floor from where the beast stands: a tile it does not see (behind a wall), or that is no floor, is neither painted red
                 nor struck. The same list serves both (sees, clip), so the warning is always what hurts
       body      it is struck at its own size, but meets walls and columns with the old guard's (WALL): it passes where that one did
       hall      it keeps to its gate hall. Only while the pet has stayed out of its reach for OUT_S does it follow, as far as the old guard would (its
                 leash), and goes back in when the pet does
       power     a full move is 1.5 of its blows at power 1.2, the sixth C.SIXTH; how much a blow is, and its health: HARD and `life` below (the user: health and
                 damage by the level recommended here). tune() lays both on the engine's body; the old guard (no kit) keeps its own numbers
       post      where it waits: C.POST tiles in front of its gate, in the open, all of it to be seen
   Without WebGL2, with window.__HD = 0 or without the forest's files: the old guard, whole.
   Tests: tests/_belhd-guards.js (node), tests/_belhd-guards-play.js (the game, a picture sheet). ---------- */
var BEL_GUARDS = (() => {
  const NAMES = {
    nacrecoil: { name: 'Nacrecoil', short: 'Nacrecoil', core: '#F1FFFD', cry: ['Hrrrm...', 'Hssss...', 'Hrrooooh!'] },
    hollowcantor: { name: 'The Hollow Cantor', short: 'Hollow Cantor', core: '#EBDDFF', cry: ['Hmmmm...', 'Ooooh...', 'Dong.'] },
    orivane: { name: 'Orivane', short: 'Orivane', core: '#FFF9E2', cry: ['Grrr...', 'Rrrah!', 'Hrraaaah!'] },
    sirocca: { name: 'Sirocca', short: 'Sirocca', core: '#F2FFF6', cry: ['Krrr...', 'Skree!', 'Skreeeee!'] },
    raku: { name: 'Raku', short: 'Raku', core: '#FFF0DC', cry: ['Hoo...', 'Hoo-ha!', 'Hraaah!'] },
  };
  /* need: metres of open way towards the pet that a move must have, or it is not chosen; lock: seconds before the blow at which its aim stands still, where the
     forest's own leave no way out on foot in a walled hall */
  const BEASTS = {
    church: { id: 'nacrecoil', sub: 'A pearl dragon the alien sea has swallowed bars the gate to the Hall of Three Tides', need: { 0: 2 }, band: 0, life: 0.157 },
    foundry: { id: 'hollowcantor', sub: 'A bell demon rings for the drowned at the foundry gate', need: { 3: 3 }, band: 1, life: 0.142 },
    storm: { id: 'orivane', sub: 'A crowned thunder dragon holds the stair to the bell platform', need: {}, lock: { 2: 0.65 }, band: 1, life: 0.140 },
    hall: { id: 'sirocca', sub: 'A forktail wyvern stoops out of the storm and lands before the risen door', need: {}, lock: { 2: 0.42 }, band: 0, life: 1.51, zone: { x: 41.5, y: 43.5, w: 22, h: 22 } },
    cistern: { id: 'raku', sub: 'A red-handed ape has made the lift his throne', need: {}, lock: { 0: 0.45, 5: 0.7 }, band: 0, life: 1.47, zone: { x: 22.5, y: 14, w: 14, h: 12 }, dir: [-1, 0] },
  };
  const C = { SPRING: 1.5, AT: 1.2, SIXTH: 2.25, HARD: 1.5, POST: 2.75, LATE: 0.6, FULL: 11, SMALL: 0.85, OUT_S: 2, WALL: 0.93 };
  const W1 = typeof window !== 'undefined' ? window : {}, hyp = Math.hypot, TAU = Math.PI * 2, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const have = id => typeof AF_BOSS !== 'undefined' && !!AF_BOSS.of(id);
  const hdOn = () => { try { return typeof HD !== 'undefined' && !!HD && HD.gpu(); } catch (e) { return false; } };
  const can = key => { const B = BEASTS[key]; return !!B && have(B.id) && hdOn(); };
  let LIVE = null;                                                              // the beast of the stage that runs now
  /* is it the beast that stands at this gate? Once a guard is set its choice holds for the stage (a lost context must not change a name mid-fight) */
  const SET = {}, is = key => (SET[key] != null ? SET[key] : can(key));

  /* its numbers, in play: a blow is HARD of the old guard's five (20n m.belHard), its health `life` of what the old one's comes to */
  function tune(key, m) { const B = BEASTS[key]; if (!SET[key] || !B || !m) return; m.belHard = B.hard || C.HARD; m.maxhp = m.hp = Math.round(m.maxhp * B.life); }
  /* its post: in front (south) of the gate where its body has room all round, near the middle, in sight of the gate; null: the old guard's */
  function post(X, key, g) { if (!SET[key] || !g) return null; const M = X.M, D = BEASTS[key].dir || [0, 1], rm = BEASTS[key].zone || ((M && M.rooms) || []).filter(r => g.x >= r.x && g.x <= r.x + r.w && g.y >= r.y - 1 && g.y <= r.y + r.h).sort((p, q) => q.w * q.h - p.w * p.h)[0]; let best = null, bs = -1e9;
    for (let dy = 2; dy <= 4.5; dy += 0.25) for (let dx = -3; dx <= 3; dx += 0.5) { const x = g.x + dx * D[1] + dy * D[0], y = g.y + dy * D[1] + dx * D[0]; if (X.blocked(x, y, C.WALL, 0) || (rm && (x < rm.x + 1 || x > rm.x + rm.w - 1 || y > rm.y + rm.h - 1))) continue; let open = 0; for (let i = 0; i < 16; i++) { const a = i / 16 * TAU, c = Math.cos(a), s = Math.sin(a); if (!X.blocked(x + c * 1.7, y + s * 1.7, 0.4, 0)) open++; if (s > -0.3 && !X.blocked(x + c * 2.6, y + s * 2.6, 0.3, 0)) open += 0.5; } const q = open * 0.22 - Math.abs(dy - C.POST) * 1.1 - Math.abs(dx) * 0.4; if (q > bs) { bs = q; best = { x, y }; } }
    return best; }
  /* the scale for a hall */
  const scaleOf = room => (room ? cl(Math.min(room.w, room.h) / C.FULL, C.SMALL, 1) : 1);

  /* ======================= the adapter: a move runner in a rift stage (pure but for X: node runs it) ======================= */
  function run(o) {
    const { X, m, id, room } = o, base = AF_BOSS.of(id), k = o.k || 1, home = { x: m.x, y: m.y }, me = X.me, M = X.M, leash = o.leash || 15, need = o.need || {}, lock = o.lock || {};
    /* the forest's own rules; only what a rift must add is laid over them, never written into them */
    const spec = Object.assign({}, base, { moves: base.moves.map((v, i) => (lock[i] != null ? Object.assign({}, v, { commit: lock[i] }) : need[i] == null ? v : id === 'hollowcantor' && i === 3 ? Object.assign({}, v, { ok: () => anyWay(need[i]) }) : Object.assign({}, v, { room: need[i] }))) });
    const vm = { x: m.x / k, y: m.y / k, a: 0, r: base.r, hp: m.hp, maxhp: m.maxhp, flash: 0, z: 0, dead: false, fl: 0 }, tgt = { x: 0, y: 0, r: 0.3 }, V1 = { key: 'pet', ref: tgt, x: 0, y: 0, r: 0.3, pet: true }, VL = [V1], NONE = [];
    const b = { id: 'guard', sp: base.sp, spec, m: vm, em: m, k, lv: 0, dmg: m.dmg, own: {}, home, pose: { k: 'idle', ix: -1, u: 0, side: 1 }, clk: 0, late: null, free: false, away: 0, flex: -9, aggro: false };
    m.r = base.r * k; const wr = Math.min(m.r, C.WALL); if (X.blocked(m.x, m.y, wr, 0) && X.freeSpot) { const p = X.freeSpot(m.x, m.y, wr); if (p) { m.x = home.x = p.x; m.y = home.y = p.y; } }
    if (room) { vm.a = Math.atan2(room.y + room.h / 2 - m.y, room.x + room.w / 2 - m.x + 1e-3); }
    const sync = () => { vm.x = m.x / k; vm.y = m.y / k; vm.hp = m.hp; vm.maxhp = m.maxhp; vm.flash = m.flash; vm.z = m.z || 0; vm.dead = !!m.dead; tgt.x = V1.x = me.x / k; tgt.y = V1.y = me.y / k; tgt.r = V1.r = me.r / k; };

    /* ---- the ground a cast sees ---- */
    const R0 = 16, NN = R0 * 2 + 1, SEE = new Uint8Array(NN * NN), RUNS = []; let seeX = 1e9, seeY = 1e9, ox = 0, oy = 0;
    const floorT = (tx, ty) => tx >= 0 && ty >= 0 && tx < M.MW && ty < M.MH && (!X.blocked(tx + 0.5, ty + 0.5, 0.05, 0) || !!(M.props && M.props.has && M.props.has(ty * M.MW + tx)));
    function look(x, y) { if (Math.abs(x - seeX) < 0.3 && Math.abs(y - seeY) < 0.3) return; seeX = x; seeY = y; ox = Math.floor(x) - R0; oy = Math.floor(y) - R0; RUNS.length = 0; const far = 8.5 * k + 1;
      for (let j = 0; j < NN; j++) { let from = -1; for (let i = 0; i <= NN; i++) { let on = 0; if (i < NN) { const tx = ox + i, ty = oy + j; on = hyp(tx + 0.5 - x, ty + 0.5 - y) < far + 6 && floorT(tx, ty) && X.los(x, y, tx + 0.5, ty + 0.5) ? 1 : 0; SEE[j * NN + i] = on; } if (on && from < 0) from = i; else if (!on && from >= 0) { RUNS.push(ox + from, ox + i, oy + j); from = -1; } } } }
    const sees = (x, y) => { const i = Math.floor(x) - ox, j = Math.floor(y) - oy; return i >= 0 && j >= 0 && i < NN && j < NN && SEE[j * NN + i] === 1; };

    /* ---- its steps ---- */
    const over = (x, y) => (room ? Math.max(room.x - x, x - room.x - room.w, room.y - y, y - room.y - room.h, 0) : Math.max(0, hyp(x - home.x, y - home.y) - 9));      // how far out of its hall
    function held(x, y, nx, ny) { if (b.free) { const d1 = hyp(nx - home.x, ny - home.y); return d1 > leash && d1 > hyp(x - home.x, y - home.y); } const o1 = over(nx, ny); return o1 > 0 && o1 > over(x, y); }
    function go(e, dx, dy) { const d = hyp(dx, dy); if (d < 1e-6) return false; if (held(e.x, e.y, e.x + dx, e.y + dy)) return true; const x0 = e.x, y0 = e.y, r = e.r; e.r = Math.min(r, wr); const hit = !!X.moveEnt(e, dx, dy, 0); e.r = r; return hit || hyp(e.x - x0, e.y - y0) < d * 0.5; }
    const step = (q, dx, dy) => { const hit = go(m, dx * k, dy * k); vm.x = m.x / k; vm.y = m.y / k; return hit; };
    /* how far it could go along a line, walked by nobody: a tenth of a tile at a time by the same mover */
    const GH = { x: 0, y: 0, r: 0, mv: 0 };
    function way(q, x0, y0, x1, y1) { const e = GH; e.x = x0 * k; e.y = y0 * k; e.r = wr; const dx = x1 * k - e.x, dy = y1 * k - e.y, n = Math.ceil(hyp(dx, dy) / 0.1); let x = e.x, y = e.y; for (let i = 0; i < n; i++) { if (go(e, dx / n, dy / n)) break; x = e.x; y = e.y; } return [x / k, y / k]; }
    let wayT = -9, wayOK = false; function anyWay(mt) { if (b.clk - wayT < 0.4) return wayOK; wayT = b.clk; const l = mt * AF_BOSS.S; wayOK = false; for (let i = 0; i < 8 && !wayOK; i++) { const a = i / 8 * TAU, p = way(vm, vm.x, vm.y, vm.x + Math.cos(a) * l, vm.y + Math.sin(a) * l); wayOK = hyp(p[0] - vm.x, p[1] - vm.y) > l - 0.15; } return wayOK; }

    /* ---- things to break (the Cantor's bells): the engine keeps every one it was ever given, so they lie in a pool ---- */
    const PROPS = b.props = [];
    function prop(c, q) { if (!X.breakable) return null; let p = PROPS.find(z => z.broken && !z.own); if (!p) { p = X.breakable({ x: 0, y: 0, r: 0.5, h: 1, hp: 1, el: q.el || 'shadow', onBreak: w => { const z = p.own; if (!z) return; p.own = null; if (z.onBreak) z.onBreak(w); } }); if (!p) return null; PROPS.push(p); if (X.propBody) X.propBody(p, q.r * k, q.h * k); }
      p.x = q.x * k; p.y = q.y * k; p.r = q.r * k; p.h = q.h * k; p.hp = q.hp; p.flash = 0; p.broken = false; p.own = q; (c.props || (c.props = [])).push(p); return p; }
    const drop = c => { if (!c || !c.props) return; for (const p of c.props) { p.broken = true; p.own = null; } c.props = null; };

    const FLOOR = { fl: 0, afq: 0 }, GND = { ground: true }, AIR = { ground: false };
    const env = {
      now: () => b.clk,
      /* one reference blow: the runner multiplies by the move's power and shares it among its parts */
      dmg: () => { const c = b.R && b.R.c; return m.dmg * (c && c.ix === 5 ? C.SIXTH / c.M.p : C.SPRING / C.AT); },
      late: () => m.hp < C.LATE * m.maxhp,
      reach: () => X.los(m.x, m.y, me.x, me.y),
      floor: () => FLOOR,
      stand: (q, x, y) => sees(x * k, y * k) && !X.blocked(x * k, y * k, 0.3, 0),
      victims: () => (me.dead ? NONE : VL),
      level: () => sees(me.x, me.y),
      hurt: (v, d, c, sub) => !!X.hurtPet(d, m, sub.ground ? GND : AIR),
      step, way, prop,
      push: (v, a, d) => { if (X.push && d > 0.05) X.push(a, d * k); },
      pull: (v, x, y, d) => { if (me.dead || me.ride || me.dodge || (X.jumpAir && X.jumpAir())) return; const dx = x * k - me.x, dy = y * k - me.y, l = hyp(dx, dy); if (l > 0.3) X.moveEnt(me, dx / l * d * k, dy / l * d * k, 0); },
      fx: (kind, c, sub) => { if (kind === 'tell') look(m.x, m.y); if (kind === 'end' || kind === 'retire') drop(c); if (kind === 'sub' && sub && !sub.sw) return; if (o.fx) o.fx(b, kind, c, sub); },      // (a part without a volume: silenced before its time)
      miss: () => {},
    };
    look(m.x, m.y); b.R = AF_BOSS.runner(spec, vm, env); Object.assign(b, { room, wr, env, look, sees, RUNS, sync, over, step, way }); sync(); if (spec.spawn) spec.spawn(b); if (o.lay) o.lay(b);

    const turn = (a, dt, rate) => { const d = AF_BOSS.angd(a, vm.a), q = rate * dt; vm.a += cl(d, -q, q); };
    function poseOf(moving) { const c = b.R.c, p = b.pose; if (c) { p.ix = c.ix; p.side = c.side; if (c.ph === 0) { p.k = 'tell'; p.u = cl(c.t / c.M.w, 0, 1); } else if (c.ph === 1) { p.k = 'strike'; p.u = cl((c.t - c.M.w) / c.M.a, 0, 1); } else { p.k = 'recover'; p.u = 0; } return; } p.k = moving ? 'walk' : 'idle'; p.ix = -1; }
    /* one frame of the fight; walk(speed): the engine's own path to the pet (round corners) */
    b.tick = (dt, walk) => {
      b.clk += dt; sync(); const d = hyp(me.x - m.x, me.y - m.y), live = !me.dead, los = live && X.los(m.x, m.y, me.x, me.y), x0 = m.x, y0 = m.y;
      if (over(me.x, me.y) <= 0) { b.away = 0; if (b.free && over(m.x, m.y) <= 0) b.free = false; } else if (!b.R.c && live) { b.away = !los || d > 6.2 * k ? b.away + dt : Math.max(0, b.away - dt); if (b.away > C.OUT_S) b.free = true; }
      const c0 = b.R.c, far = !c0 && live && d > 6.2 * k; b.jam = far ? (b.jam || 0) + dt : 0; if (b.jam > 0.6) { if (b.jx != null && hyp(m.x - b.jx, m.y - b.jy) < 0.8) b.path = b.clk + 1; b.jam = dt; } if (b.jam <= dt) { b.jx = m.x; b.jy = m.y; }      // (caught on a door's side: the engine's path for a second)
      if (!c0 && live && walk && (!los || b.clk < (b.path || 0) || (b.free && over(m.x, m.y) > 0 && over(me.x, me.y) <= 0))) { const r = m.r; m.r = wr; walk((spec.speed || 3) * k); m.r = r; if (held(x0, y0, m.x, m.y)) { m.x = x0; m.y = y0; } sync(); if (hyp(m.x - x0, m.y - y0) > 1e-4) turn(Math.atan2(m.y - y0, m.x - x0), dt, 5); }
      b.R.tick(dt, live ? tgt : null); sync(); const mv = hyp(m.x - x0, m.y - y0); if (mv > 0.002) b.mvT = b.clk; poseOf(b.mvT != null && b.clk - b.mvT < 0.12);
    };
    /* it is led by the old guard's script: held, waking, going home */
    b.rest = (dt, pose, x0, y0) => { if (b.R.c) b.R.retire(); b.free = false; b.away = 0; sync(); const mv = x0 == null ? 0 : hyp(m.x - x0, m.y - y0); if (mv > 1e-4) turn(Math.atan2(m.y - y0, m.x - x0), dt, 5); else if (pose === 'call') turn(Math.atan2(me.y - m.y, me.x - m.x), dt, 4); b.pose.k = mv > 1e-4 ? 'walk' : pose; b.pose.ix = -1; };
    b.frame = dt => { sync(); if (spec.frame) spec.frame(b, dt); };
    return b;
  }

  /* ======================= in the stage ======================= */
  const say = (n, e) => { try { console.error('BEL_GUARDS ' + n, e); } catch (q) {} };
  const AFX = () => (typeof AF_FX !== 'undefined' ? AF_FX : null);
  /* the look of a blow: the beast's own effects (30g9); without them a plain ring */
  function fx(b, kind, c, sub) {
    const X = b.X; if (kind === 'tell') { warn(b, c); } else if (kind === 'retire' || kind === 'end') { if (kind === 'retire') hush(b); } if (kind === 'sub') blow(b);
    if (kind === 'strike' && X.shake) X.shake(3, 0.12); if (b.F && AFX().boss(b, kind, c, sub)) { if (kind === 'sub' && X.shake) X.shake(4, 0.15); return; }
    if (kind !== 'sub' || !sub) return; const sh0 = sub.s ? sub.s(0) : sub.sw, s = Array.isArray(sh0) ? sh0[0] : sh0; if (!s) return; const x = (s.k === 0 ? s.x + Math.cos(s.a) * s.len * 0.5 : s.x) * b.k, y = (s.k === 0 ? s.y + Math.sin(s.a) * s.len * 0.5 : s.y) * b.k, r = (s.k === 0 ? s.w : Math.min(s.r1, 3)) * b.k; X.ring(x, y, 0.2, r, 0.28, b.spec.col.tell, 0.2); X.sparks(x, y, b.spec.col.tell, 8, 5); }

  /* ---- its voice: the forest's own warnings (30k4a), each ending as the blow lands ---- */
  const VO = () => (typeof AF_VOICE !== 'undefined' && typeof sfx !== 'undefined' && sfx.voice ? AF_VOICE : null);
  const leadOf = (b, ix) => { const L = b.leads || (b.leads = []); return L[ix] != null ? L[ix] : (L[ix] = VO().lead(b.spec, ix)); };
  const sound = (b, key, make) => { const S = b.snd || (b.snd = {}); return S[key] !== undefined ? S[key] : (S[key] = make() || null); };
  function hear(b, s, vol, off) { if (!s || typeof st !== 'undefined' && st && st.sound === false) return null; const d = hyp(b.em.x - b.X.me.x, b.em.y - b.X.me.y), q = cl(1 - (d - 9) / 25, 0, 1); try { return sfx.voice(s, AF_VOICE.SR, { vol: 0.2 * vol * q * q, pan: cl((b.em.x - b.X.me.x) / 12, -0.7, 0.7), off: off || 0 }); } catch (e) { return null; } }
  function hush(b) { if (b.v) { b.v.stop(); b.v = null; } b.vc = null; }
  function warn(b, c) { const A = VO(); hush(b); if (!A) { if (b.X.sfx && b.X.sfx.hum) b.X.sfx.hum(); return; } b.vs = sound(b, c.ix, () => A.warn(b.spec.id, c.ix, leadOf(b, c.ix))); b.v = hear(b, b.vs, 1, 0); b.vc = c; b.vt = b.X.g.t; b.vq = 0; }
  function blow(b) { const A = VO(); if (A) hear(b, sound(b, 'blow', () => A.blow(b.spec.id)), 0.9, 0); }
  /* the warning keeps to the wind-up's own clock (a chilled or stunned beast winds up slower) */
  function voiceTick(b, dt) { const c = b.vc; if (!c) return; if (c.dead || b.R.c !== c || b.em.dead) { hush(b); return; } if (c.t >= leadOf(b, c.ix) - 0.02) { b.vc = b.v = null; return; } b.vq -= dt; const at = b.X.g.t - b.vt; if (Math.abs(at - c.t) > 0.14 && b.vq <= 0) { if (b.v) b.v.stop(); b.v = c.t === b.vm ? null : hear(b, b.vs, 1, c.t); b.vt = b.X.g.t - c.t; b.vq = 0.35; } b.vm = c.t; }

  /* ---- what the forest's drawing asks of a stage, in the beast's own space ---- */
  function viewOf(b) { const X = b.X, k = b.k, me = { get x() { return X.me.x / k; }, get y() { return X.me.y / k; }, get r() { return X.me.r / k; }, get dead() { return X.me.dead; } };
    return { g: X.g, me, mons: [], get zones() { return k === 1 ? X.zones : null; }, sx: x => X.sx(x * k), sy: y => X.sy(y * k), Tz: () => X.Tz() * k, W: X.W, H: X.H, shake: X.shake, jumpAir: X.jumpAir }; }

  /* 20n placeGuard asks: is there a beast for this gate? -> the options of EVIL_MINI.spawn, or null */
  function dress(key) { SET[key] = can(key); return SET[key]; }
  /* and hands the engine's body over once it stands there */
  function take(X, key, m, Cx) {
    const B = BEASTS[key]; if (!SET[key] || !m || !m.calMini) return null; const N = B.nm || NAMES[B.id], S = m.calMini, room = B.zone || ((X.M && X.M.rooms) || []).filter(r => m.x >= r.x && m.x < r.x + r.w && m.y >= r.y && m.y < r.y + r.h).sort((p, q) => q.w * q.h - p.w * p.h)[0] || null;
    let b; try { b = run({ X, m, id: B.id, k: scaleOf(room), room, leash: S.leash || 15, need: B.need, lock: B.lock, fx, lay: b2 => lay(b2) }); } catch (e) { say('take', e); return null; }
    S.home.x = m.x; S.home.y = m.y; b.X = X; b.key = key; b.band = B.band; b.view = viewOf(b); LIVE = b; m.belBeast = b; m.tall = (b.spec.tall || 0) * b.k; /* v650 HD: how much higher than its circle says it stands, tiles: its plate and words */ m.phase = 0; m.bk = Object.assign({}, m.bk, { ai: 'belbeast', spd: (b.spec.speed || 3) * b.k }); m.z = 0;
    const G = ((typeof EVIL_MINI !== 'undefined' && EVIL_MINI.guards(X)) || []).find(q => q.m === m); b.G = G || null; if (G) { G.def = S.def = Object.assign({}, S.def, { cry: N.cry, short: N.short }); }
    m.hdBoss = (c, q, x, y, r) => drawBody(b, c, x, y, r);
    { const h = typeof HD !== 'undefined' && HD && HD.on() && HD.ctx(); if (h && h.X === X) equip(b, h); }      // (a guard that comes later than its stage)
    { const A = VO(); if (A) b.todo = [() => sound(b, 'call', () => A.arrive(B.id)), () => sound(b, 'blow', () => A.blow(B.id))].concat([0, 1, 2, 3, 4, 5].map(ix => () => sound(b, ix, () => A.warn(B.id, ix, leadOf(b, ix))))); }      // (its voice, for one that comes later than its stage's loading: one sound every few frames; those made already cost nothing)
    const L = Cx.layer; Cx.layer = { update(dt) { if (L) L.update(dt); try { frame(b, dt); } catch (e) { if (!b.bad) { b.bad = 1; say('frame', e); } } }, drawGround(c) { if (L) L.drawGround(c); drawGround(b, c); }, drawOver(c) { if (L) L.drawOver(c); if (b.fell && b.spec.falling && G && G.fall) try { b.spec.falling(c, b, G.fall, X); } catch (e) { if (!b.bad3) { b.bad3 = 1; say('falling', e); } } words(b, c); } };
    return b;
  }
  /* Nacrecoil lies coiled round his own head at his post, not stretched out through the wall */
  function lay(b) { const tr = b.own.tr; if (!tr) return; const m = b.m, r = 1.35; for (let i = 0; i < tr.length; i++) { const a = m.a - Math.PI / 2 - i * 0.22 / r; tr[i][0] = m.x - Math.cos(m.a - Math.PI / 2) * r + Math.cos(a) * r; tr[i][1] = m.y - Math.sin(m.a - Math.PI / 2) * r + Math.sin(a) * r; } }

  /* the engine's hook for a boss's frame (20b updBoss). Held, waking and going home are the old guard's own script */
  function ai(m, A, X, B) {
    const b = m.belBeast, S = m.calMini, old = DunAI.boss.evilmini; if (!b || !S) return; b.aiT = X.g.t; m.atkCd = 1;      // (no blow without a warning: its body does not hurt)
    const x0 = m.x, y0 = m.y, r = m.r; m.kbx = m.kby = 0;      // (too heavy to be pushed: the engine would push it by its full size, out of every column)
    if (S.hold || !S.woke || m.act === 'wake' || m.act === 'home') { const was = m.act; if (m.act === 'cast') m.act = 'move'; m.r = b.wr; old(m, A, X, B); m.r = r; if (m.act === 'wake' && was !== 'wake') call(b); b.aggro = m.act === 'wake'; b.rest(A.dt, m.act === 'wake' ? 'call' : 'idle', x0, y0); b.pose.u = m.act === 'wake' ? cl(m.actT / 1.3, 0, 1) : 0; return; }
    const me = X.me; if (!me.dead && !b.R.busy() && hyp(me.x - S.home.x, me.y - S.home.y) > (S.leash || 15)) { m.act = 'move'; m.cd = 9; old(m, A, X, B); b.rest(A.dt, 'idle'); return; }
    /* the trail it leaves, to walk home by */
    S.trT = (S.trT || 0) - A.dt; if (S.trT <= 0) { S.trT = 0.4; const l = S.trail[S.trail.length - 1] || S.home; if (hyp(l.x - m.x, l.y - m.y) > 0.8) { S.trail.push({ x: m.x, y: m.y }); if (S.trail.length > 120) S.trail.shift(); } }
    b.aggro = true; b.tick(A.dt, A.walk); m.act = b.R.busy() ? 'cast' : 'move'; m.face = Math.cos(b.m.a) >= 0 ? 1 : -1;
    if (!b.raged && m.hp < C.LATE * m.maxhp) { b.raged = true; const col = b.spec.col.bar; try { X.banner('ENRAGED!', m.bname, col, 1.4, true); X.flash(0.4, col); X.shake(10, 0.5); X.ring(m.x, m.y, 0.3, 5, 0.6, col, 0.4); X.sfx.hum(); } catch (e) {} call(b); }
  }
  if (typeof DunAI !== 'undefined' && DunAI.boss) DunAI.boss.belbeast = ai;
  function call(b) { const A = VO(); if (A) hear(b, sound(b, 'call', () => A.arrive(b.spec.id)), 1, 0); }

  /* every frame of play, after the old layer's */
  function frame(b, dt) {
    const m = b.em, X = b.X, G = b.G; if (b.todo && b.todo.length && (b.todoN = (b.todoN || 0) + 1) % 6 === 0) try { b.todo.shift()(); } catch (e) { b.todo = null; }
    /* (the loading screen ends after 22 s on a slow device, its work done or not: what is left of the model is made while the beast waits, and at once when the pet comes near) */
    if (!m.dead && !b.whole && typeof AF_WARM !== 'undefined') { const id = b.spec.id; if (AF_WARM.ready(id)) b.whole = true; else { if (!AF_WARM.list.includes(id)) AF_WARM.want([id], 0); if (hyp(X.me.x - m.x, X.me.y - m.y) < 11) { AF_WARM.finish(id); b.whole = true; } else AF_WARM.work(6); } }
    if (!m.dead) { b.frame(dt); if (b.aiT != null && X.g.t - b.aiT > 0.05 && m.stun > 0) b.pose.k = 'stun'; if (!m.aggro && b.R.c) b.R.retire(); if (!m.aggro && !b.R.c) b.pose.k = 'idle'; voiceTick(b, dt); }
    else if (!b.fell) { b.fell = true; b.R.retire(); hush(b); for (const p of b.props) { p.broken = true; p.own = null; } if (G && G.fall && !G.fall.cv) lastLook(b, G.fall); if (b.spec.fell) { try { b.spec.fell(b, G && G.fall); } catch (e) { say('fell', e); } if (VO() && AF_VOICE.fall) hear(b, sound(b, 'fall', () => AF_VOICE.fall(b.spec.id)), 1, 0); } /* v649 HD: a beast with a fall of its own (339b) */ }
    if (b.F) b.F.update(dt); view(b);
  }
  /* its last picture, for the fall (20zz9 drawFall: the black fire leaves it, the shell breaks) */
  function lastLook(b, F) { try { const X = b.X, T = X.Tz(), w = Math.round(9 * T * b.k), h = Math.round(8 * T * b.k), sp = b.own.spare /* vNEXT HD: (a canvas of 9 to 8 made behind the loading screen, 379: a fall makes none) */, sc = sp ? sp.width / w : Math.min(1.5, W1.devicePixelRatio || 1), o = sp || document.createElement('canvas'); if (!sp) { o.width = Math.ceil(w * sc); o.height = Math.ceil(h * sc); } b.own.spare = null; const c = o.getContext('2d'); c.scale(sc, sc); const x = w / 2, y = h * 0.6; b.m.dead = false; b.m.flash = 0; b.pose.k = 'exposed'; b.pose.u = 0; b.spec.draw(c, b, { X: x, Y: y, T: T * b.k, t: X.g.t, pose: b.pose }); b.m.dead = true;
      F.cv = o; F.sc = sc; F.sz = F.cw = w; F.ch = h; F.h = m0(b) * 2.5; F.oy = y + 0.75 * F.h * T / 2.5; } catch (e) { say('fall', e); } }
  const m0 = b => b.spec.r * b.k;

  /* a phone sees eight tiles across, the shapes run to seven either way: the view eases back while it fights and leans a third of the way to it (as in the
     forest). The stage's own camera goes first */
  function view(b) { const R = b.X.rift, md = R && R.self && R.self.mod; if (!md || md.__beast) return; md.__beast = 1; const c0 = md.cam, out = { x: 0, y: 0, k: 1, zoom: 1 };
    md.cam = () => { const v = c0 && c0(); if (v) return v; const X = b.X, m = b.em, me = X.me; if (m.dead || me.dead || !b.aggro || !m.aggro || hyp(m.x - me.x, m.y - me.y) > 11) return null; out.x = me.x + (m.x - me.x) * 0.34; out.y = me.y + (m.y - me.y) * 0.34; out.zoom = X.W() / (X.TS ? X.TS() : 47) < 12 ? 0.7 : 0.82; return out; }; }

  /* ---- drawing ---- */
  const UN = []; let QX = null, QS = null, QK = 1, QC = null;
  function path() { const c = QC, s = QS, T = QX.Tz() * QK, sx = QX.sx, sy = QX.sy, k = QK; c.beginPath();
    if (s.k === 2) { for (let i = 0; i < s.pts.length; i++) { const p = s.pts[i]; if (i) c.lineTo(sx(p[0] * k), sy(p[1] * k)); else c.moveTo(sx(p[0] * k), sy(p[1] * k)); } c.closePath(); return; }
    const X0 = sx(s.x * k), Y0 = sy(s.y * k); if (s.k === 0) { const ca = Math.cos(s.a) * T, sa = Math.sin(s.a) * T, h = s.w / 2; c.moveTo(X0 + sa * h, Y0 - ca * h); c.lineTo(X0 + ca * s.len + sa * h, Y0 + sa * s.len - ca * h); c.lineTo(X0 + ca * s.len - sa * h, Y0 + sa * s.len + ca * h); c.lineTo(X0 - sa * h, Y0 + ca * h); c.closePath(); return; }
    let a0 = s.a - s.h, a1 = s.a + s.h; if (s.h >= Math.PI) { a0 = 0; a1 = TAU; } if (s.gh > 0) { a0 = s.ga + s.gh; a1 = s.ga - s.gh + TAU; } const r1 = Math.max(0.01, s.r1 * T), r0 = s.r0 * T;
    if (a1 - a0 >= TAU - 1e-6) { c.arc(X0, Y0, r1, 0, TAU); c.closePath(); if (s.r0 > 0.01) { c.moveTo(X0 + r0, Y0); c.arc(X0, Y0, r0, TAU, 0, true); c.closePath(); } return; }
    c.arc(X0, Y0, r1, a0, a1); if (s.r0 > 0.01) c.arc(X0, Y0, r0, a1, a0, true); else c.lineTo(X0, Y0); c.closePath(); }
  const red = (c, s, T, u, live) => { if (!s) return; if (Array.isArray(s)) { for (const q of s) red(c, q, T, u, live); return; } QS = s; AF.redArea(c, path, T, u, live); };
  /* v649 HD: (a move with `union`) what comes after is laid beside this area, not over it: parts that cross are one red, not a darker one */
  const beside = (c, s) => { if (!s) return; if (Array.isArray(s)) { for (const q of s) beside(c, q); return; } QS = s; path(); c.rect(-1e4, -1e4, 3e4, 3e4); c.clip('evenodd'); };
  /* only the floor the cast sees */
  function clip(b, c) { const L = b.RUNS, X = b.X, T = X.Tz(); c.beginPath(); for (let i = 0; i < L.length; i += 3) { const x = X.sx(L[i]), y = X.sy(L[i + 2]); c.rect(x, y, (L[i + 1] - L[i]) * T, T + 0.6); } c.clip(); }
  /* all the floor of its hall and just round it, up: tiles more to the north (for what stands): the forest's effects end at the drop and at the walls */
  function hallClip(b, c, up) { let L = b.HR; const X = b.X, T = X.Tz(); if (!L) { L = b.HR = []; const M = X.M, r = b.room || { x: b.home.x - 9, y: b.home.y - 9, w: 18, h: 18 }; for (let y = Math.floor(r.y) - 5; y < r.y + r.h + 5; y++) { let from = -1; for (let x = Math.floor(r.x) - 5; x <= r.x + r.w + 5; x++) { const on = x < r.x + r.w + 5 && (!X.blocked(x + 0.5, y + 0.5, 0.05, 0) || !!(M.props && M.props.has && M.props.has(y * M.MW + x))); if (on && from < 0) from = x; else if (!on && from >= 0) { L.push(from, x, y); from = -1; } } } }
    c.beginPath(); for (let i = 0; i < L.length; i += 3) c.rect(X.sx(L[i]), X.sy(L[i + 2] - up), (L[i + 1] - L[i]) * T, (1 + up) * T + 0.6); c.clip(); }
  function drawGround(b, c) {
    const X = b.X, R = b.R, cs = R.c, T = X.Tz(), k = b.k; if (b.F) { c.save(); hallClip(b, c, 0); try { b.F.ground(c); if (b.spec.ground && !b.em.dead) b.spec.ground(c, b, { X: X.sx(b.em.x), Y: X.sy(b.em.y), T: T * k }); /* v649 HD: a beast's own light on the floor, under every warning */ } catch (e) { b.F = null; say('fx', e); } c.restore(); } if (b.em.dead || !cs || !cs.subs || cs.ph > 1) return;
    const ta = cs.t - cs.M.w; QX = X; QC = c; QK = k; c.save(); clip(b, c); c.lineJoin = 'round'; UN.length = 0;
    for (const q of cs.subs) { if (ta > q.t1 || (q.from != null && cs.t < q.from)) continue; /* v649 HD: from: seconds from the wind-up's start at which a later part is first shown */ const f0 = q.from || 0, u = cl((cs.t - f0) / Math.max(0.05, cs.M.w + q.t0 - f0), 0, 1), live = cs.ph === 1 && ta >= q.t0; if (cs.mv.union) { UN.push(q); if (UN.length === 1) c.save(); } red(c, q.sw, T * k, u, false); if (cs.mv.union) beside(c, q.sw); else if (live) red(c, q.s ? q.s(q.t1 > q.t0 ? cl((ta - q.t0) / (q.t1 - q.t0), 0, 1) : 1) : q.sw, T * k, 1, true); }
    if (UN.length) { c.restore(); for (const q of UN) if (cs.ph === 1 && ta >= q.t0) red(c, q.s ? q.s(q.t1 > q.t0 ? cl((ta - q.t0) / (q.t1 - q.t0), 0, 1) : 1) : q.sw, T * k, 1, true); UN.length = 0; }
    c.restore(); for (const q of cs.subs) if (q.label && ta < q.t0 && sees(b, q)) label(b, c, q, T * k); if (cs.mv.mark) { c.save(); hallClip(b, c, 0); try { cs.mv.mark(c, cs, b.mk || (b.mk = { get T() { return X.Tz() * k; }, sx: x => X.sx(x * k), sy: y => X.sy(y * k), get t() { return X.g.t; } })); } catch (e) {} c.restore(); } }
  const font = (px, w) => `${w || 800} ${px}px ${typeof arcFont !== 'undefined' ? arcFont : 'sans-serif'}`;
  function label(b, c, q, T) { const s = Array.isArray(q.sw) ? q.sw[0] : q.sw; if (!s) return; const X = b.X, d = s.k === 0 ? s.len * 0.6 : (s.r0 + s.r1) * 0.5, x = X.sx((s.x + Math.cos(s.a) * d) * b.k), y = X.sy((s.y + Math.sin(s.a) * d) * b.k); c.save(); c.globalAlpha = 0.95; c.lineJoin = 'round'; c.font = font(Math.max(11, T * 0.42), 900); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineWidth = 3; c.strokeStyle = 'rgba(0,0,0,.6)'; c.strokeText(q.label, x, y); c.fillStyle = '#FFFFFF'; c.fillText(q.label, x, y); c.restore(); }
  const sees = (b, q) => { const s = Array.isArray(q.sw) ? q.sw[0] : q.sw; if (!s) return false; const d = s.k === 0 ? s.len * 0.6 : (s.r0 + s.r1) * 0.5; return b.sees((s.x + Math.cos(s.a) * d) * b.k, (s.y + Math.sin(s.a) * d) * b.k); };      // (no number over the drop)
  const VW = { X: 0, Y: 0, T: 0, t: 0, pose: null, tint: null };
  function drawBody(b, c, x, y, r) { c.save(); if (b.em.flash > 0 && !b.spec.solid /* vNEXT HD: (379) a dark body under a pet that never stops hitting was see-through nearly all the time: these only blink */) c.globalAlpha = 0.75; VW.X = x; VW.Y = y; VW.T = b.X.Tz() * b.k; VW.t = b.X.g.t; VW.pose = b.pose; VW.tint = BEASTS[b.key] && BEASTS[b.key].tint || null; try { b.spec.draw(c, b, VW); } catch (e) { if (!b.bad2) { b.bad2 = 1; say('draw', e); } c.fillStyle = b.spec.col.body; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); } c.restore(); b.em.ownShade = !!b.m.ownShade; return true; }
  /* the move's name and its tell over the plate, with the wind-up's gauge */
  function words(b, c) { const m = b.em, cs = b.R.c, X = b.X; if (m.dead || !m.aggro) return; const stun = b.pose.k === 'stun'; if (!stun && (!cs || cs.ph !== 0)) return; const T = X.Tz(), hw = T * 1.9, q = hudFree(X.sx(m.x) - hw, X.sy(m.y) - (1.75 * m.r + 0.35 + (m.tall || 0)) * T - Math.max(11, T * 0.28) - T * 1.4, hw * 2, T * 1.05, X.W()), x = q.x + hw, top = q.y + T * 0.45;      // (moved aside where the HUD would cover them: they are the warning)
    const a = stun ? 'STUNNED' : b.up && b.up.c === cs ? b.up.s : (b.up = { c: cs, s: cs.M.name.toUpperCase() }).s, t = stun ? '' : cs.mv.tell || ''; c.save(); c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.font = font(Math.max(11, T * 0.34), 900); c.lineWidth = 3.5; c.strokeStyle = 'rgba(0,0,0,.72)'; c.strokeText(a, x, top); c.fillStyle = '#FFFFFF'; c.fillText(a, x, top);
    if (t) { c.font = font(Math.max(9, T * 0.24), 700); c.strokeText(t, x, top + T * 0.36); c.fillStyle = '#FFE9A0'; c.fillText(t, x, top + T * 0.36); } if (!stun) { const w = T * 1.6; c.fillStyle = 'rgba(0,0,0,.55)'; c.fillRect(x - w / 2 - 1, top - T * 0.42, w + 2, 6); c.fillStyle = '#FFFFFF'; c.fillRect(x - w / 2, top - T * 0.42 + 1, w * cl(cs.t / cs.M.w, 0, 1), 4); } c.restore(); }

  /* ======================= its model, effects and sounds, behind the loading screen (HD's part of the stage) ======================= */
  /* the forest's programs a stage needs beside the rift's own: its beast's kit and the pieces of its blows */
  const KEY = { 0: 'church', 3: 'foundry', 6: 'storm', 1: 'hall', 4: 'cistern' };
  function ranges(stage, K2) { const B = BEASTS[(K2 || KEY)[stage]]; if (!B || !have(B.id)) return []; const K = typeof AF_WARM !== 'undefined' && AF_WARM.kit(B.id); return (K ? [K.range] : []).concat('props'); }
  const PIECES = { nacrecoil: b => { for (let i = 0; i < 8; i++) AF_FX.piece('crest', 0, null, i); for (const n of ['crown', 'column', 'pearl']) AF_FX.piece(n); AF_FX.piece('chunk', b); AF_FX.piece('petal', 0); } };
  let dry = null;
  function equip(b, ctx) { if (b.F || !AFX()) return; b.F = AF_FX.make(b.view); AF_FX.cur = b.F; b.F.band(b.band); if (typeof AF_PK !== 'undefined') AF_PK.light(ctx.light);
    /* (is he in water? asked of the forest's terrain, which must not be made here: of this stage's own shallows instead) */
    if (typeof AF_NACRE !== 'undefined' && AF_NACRE.water && !dry) { dry = AF_NACRE.water; AF_NACRE.water = (x, y) => { const q = LIVE; try { return !!q && typeof BEL !== 'undefined' && !!BEL.inShallow(q.X, x * q.k, y * q.k); } catch (e) { return false; } }; } }
  const part = KEY => ({      // (v649 HD: which guard stands at which stage: another rift hands in its own table, 339)
    start(ctx) { const B = BEASTS[KEY[ctx.stage]], b = LIVE; if (B && have(B.id) && typeof AF_WARM !== 'undefined') AF_WARM.want([B.id], 0); if (b && b.X === ctx.X) equip(b, ctx); },
    jobs(ctx) { const B = BEASTS[KEY[ctx.stage]], b = LIVE && LIVE.X === ctx.X ? LIVE : null, J = [], A = VO(); if (!B || !have(B.id)) return J; const id = B.id;
      if (typeof AF_WARM !== 'undefined') { for (let i = 0; i < 50; i++) J.push(() => AF_WARM.work(10)); J.push(() => AF_WARM.finish(id)); const D = typeof AF_BM !== 'undefined' && AF_BM.DEF[id]; if (D && D.items) J.push(() => { D.items({ ch: { gm: 1 }, th: 0 }, { t: 0 }); }); }
      J.push(() => { const f = PIECES[id] || AF_BOSS.of(id).ahead; if (f && AFX()) f(B.band); }); if (A && b) { for (let ix = 0; ix < 6; ix++) J.push(() => sound(b, ix, () => A.warn(id, ix, leadOf(b, ix)))); J.push(() => { sound(b, 'blow', () => A.blow(id)); sound(b, 'call', () => A.arrive(id)); }); } return J; },
    ents(out) { const b = LIVE; if (!b || !b.F) return; const n = out.length; b.F.ents(out); for (let i = n; i < out.length - 1; i++) { const e = out[i][1]; out[i][1] = { draw(c) { c.save(); hallClip(b, c, 0.8); e.draw(c); c.restore(); } }; } if (b.spec.ents && !b.em.dead) try { b.spec.ents(b, out); } catch (e) { if (!b.bad4) { b.bad4 = 1; say('ents', e); } } /* v649 HD: what a beast of its own stands on the floor */ },      // (the last is the air over all)
    leave(ctx) { const b = LIVE && LIVE.X === ctx.X ? LIVE : null; if (!b && !BEASTS[KEY[ctx.stage]]) return; if (b) { LIVE = null; hush(b); b.snd = null; if (b.F) { b.F.clear(); if (AF_FX.cur === b.F) AF_FX.cur = null; b.F = null; } } if (AFX()) { AF_FX.free(); if (typeof AF_PK !== 'undefined') { AF_PK.free(); AF_PK.light('shore'); } } if (typeof AF_WARM !== 'undefined') AF_WARM.stop(); if (dry) { AF_NACRE.water = dry; dry = null; } for (const q in SET) delete SET[q]; },
  });
  if (typeof HD !== 'undefined' && HD && HD.use) HD.use('belfry', 'guards', part(KEY));

  /* ======================= the words ======================= */
  /* every text of 20n reads the guard's name, line and colour from its table: they answer for whoever stands there */
  try { const T = typeof BEL !== 'undefined' && BEL.GUARDS; if (T) for (const key in BEASTS) { const d = T[key]; if (!d || d.__beast) continue; d.__beast = 1; const N = NAMES[BEASTS[key].id], col = have(BEASTS[key].id) ? AF_BOSS.of(BEASTS[key].id).col : null, old = { name: d.name, short: d.short, sub: d.sub, palette: d.palette }, pal = Object.assign({}, d.palette, col ? { col: col.bar, glow: col.body, core: N.core } : null), now = { name: N.name, short: N.short, sub: BEASTS[key].sub, palette: pal };
    for (const f of ['name', 'short', 'sub', 'palette']) Object.defineProperty(d, f, { configurable: true, enumerable: true, get: () => (is(key) ? now[f] : old[f]) }); } } catch (e) { say('words', e); }

  /* v649 HD: other gates (Rift 2: 339): their lines join the table, whose every use is by key; b.nm a name of its own for a beast that stands twice, b.hard, b.tint */
  const add = o => { for (const k in o) BEASTS[k] = o[k]; };
  return { C, BEASTS, NAMES, add, part, can, is, dress, post, tune, take, run, ranges, scaleOf, inShape: (s, x, y, r) => AF_BOSS.inShape(s, x, y, r), get live() { return LIVE; }, _fx: fx };
})();
if (typeof window !== 'undefined') window.BEL_GUARDS = BEL_GUARDS;
