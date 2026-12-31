// (AF-pop, W3) Ancient Forest: what the population's and the species' node tests share. No browser.
//   load()    the survey (30a), the core (30b), the population (30f), the species (30f2) and the hunt director (30h, 30h2),
//             evaluated the way the build does (one strict scope): the rules of AF_POP are pure and run here as in the game.
//   world()   the same plus the baked ground and the world module (30c, 30d) behind a STAND-IN ENGINE: just what the forest's
//             modules and a monster's AI reach for in 20b (spawnMon with the Tower's own stat formula, the monsters' update
//             with FR.idle / DunAI.mon, warn zones whose end is their strike, hurtPet / hitMon / killMon with the forest's
//             hooks FR.canHurt / FR.canHit / FR.onKill, aggroPack, the flow window). It is a stand-in: what the real engine
//             does with the same modules is tests/_forest-pop-play.js (browser).
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const seeded = seed => { let s = seed >>> 0; return () => { s = (s + 0x6D2B79F5) | 0; let t = Math.imul(s ^ (s >>> 15), 1 | s); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; };
/* the Tower's floor table, the lines of 20-dun-data.js floorDef that a monster's numbers read */
const floorDef = n => { const k = n - 1, gh = Math.max(0, Math.min(1, (n - 1) / 119)), secHp = n >= 10 ? 4 : 1, secDmg = n >= 10 ? 2 : 1;
  return { n, k, hpMul: (1 + 0.26 * k + 0.012 * k * k) * 0.9, dmgMul: (1 + 0.13 * k) * 1.1, monHp: (4 + 6 * gh) * secHp * (n <= 9 ? 0.7 : 1), monDmg: (1.35 + 0.65 * gh) * secDmg * (n <= 9 ? 0.7 : 1) }; };
const SRC = {};
function load(o) {
  o = o || {}; const survey = process.env.AF_SURVEY === '1' && !o.packs; if (survey) o = Object.assign({}, o, { packs: { MORE: [], STAND: {}, PACKS: [] } });   /* AF_SURVEY=1: the survey's 880 slots alone, three districts open (the rules' own suites) */
  const files = o.files || ['30a-forest-data.js', '30a3-forest-packs.js', '30b-forest-core.js'].concat(o.world ? ['30c-forest-terrain.js', '30d-forest-world.js'] : [], ['30f-forest-pop.js', '30f2-forest-species.js', '30h-forest-hunt.js', '30h2-forest-trails.js']), key = files.join('|') + (o.tail || '') + (o.packs ? JSON.stringify(o.packs) : '');
  if (!SRC[key]) SRC[key] = `(() => { 'use strict';\n${files.map(f => (o.packs && f === '30a3-forest-packs.js' ? 'const AF_PACKS = ' + JSON.stringify(o.packs) + ';' : rd(f))).join('\n')}\nreturn { AF, AF_PACKS: typeof AF_PACKS !== 'undefined' ? AF_PACKS : null, AF_PK: typeof AF_PK !== 'undefined' ? AF_PK : null, AF_DATA, AF_POP, AF_SPECIES, AF_HUNT, AF_TRAILS, AF_TERRAIN: typeof AF_TERRAIN !== 'undefined' ? AF_TERRAIN : null, X: ${o.tail || 'null'} }; })()`;
  const M2 = Object.create(Math); M2.random = seeded(o.seed || 12345);
  const ctx = Object.assign({ console, performance, Math: M2, DLV_MAX: 200, TOWER_TOP: 120, floorDef, MON: {}, DunAI: { mon: {} }, DunArt: { MP: {}, EXT: {}, NF: {} },
    BIOMES: {}, BIOME_ORDER: ['halls'], DARK_COL: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, reduceMotion: false, st: null }, o.extra || {});
  const L = vm.runInNewContext(SRC[key], ctx, { filename: 'forest-pop-bundle.js' }); L.ctx = ctx; L.floorDef = floorDef; if (survey) { L.AF_POP.C.PASS = [1, 4, 5]; L.AF_POP.C.POOL = 48; } return L;
}
/* the rules alone, on a clock the test owns; with the real hunt director when asked */
function rig(o) {
  o = o || {}; const L = o.L || load({ seed: o.seed }); let now = o.t0 != null ? o.t0 : 1000;
  const R = { L, AF: L.AF, D: L.AF_DATA, P: L.AF_POP, log: [], counts: {}, now: () => now, set: t => { now = t; }, gate: null, listeners: [] };
  const emit = (n, p) => { R.counts[n] = (R.counts[n] || 0) + 1; if (R.keep !== false) R.log.push([n, p]); for (const f of R.listeners) f(n, p); if (n === 'af:hunt:hold' && R.core) R.core.hold(p); return 1; };
  R.emit = emit;
  R.mk = state => { R.core = L.AF_POP.create({ state, now: () => now, emit, enabled: o.enabled, hooks: { gate: (ix, t) => (R.gate ? R.gate(ix, t) : null), bodies: o.bodies || undefined } }); if (R.H) { R.core.bind({ hunt: R.H }); R.core.restore(); } return R.core; };
  if (o.hunt) { R.adapter = { evac: [], resumed: [], evacuate(d, q) { R.adapter.evac.push({ d, by: q.by, n: q.habs.length, t: now }); }, resume(d) { R.adapter.resumed.push({ d, t: now }); } };
    R.mkHunt = state => (R.H = L.AF_HUNT.create({ state, now: () => now, emit, stats: () => 1000, bodies: null, pop: R.adapter, geo: null })); R.mkHunt(o.huntState); }
  R.mk(o.state);
  R.run = (ms, step, each) => { const end = now + ms; step = step || 250; while (now < end) { now = Math.min(end, now + step); if (R.H) R.H.tick(); R.core.tick(); if (each) each(now); } };
  /* a save and a load: the branches as JSON, cleaned as 04-state would, new rules on them */
  R.reload = () => { const pop = JSON.parse(JSON.stringify(R.core.state())), hs = R.H ? JSON.parse(JSON.stringify(R.H.state())) : null; if (R.H) R.mkHunt(L.AF_HUNT.clean(hs)); return R.mk(L.AF_POP.clean(pop)); };
  return R;
}
/* the forest's modules behind a stand-in engine */
function world(o) {
  o = o || {}; const L = load({ world: true, seed: o.seed, files: o.files, extra: o.extra, packs: o.packs, tail: o.tail }), { AF, ctx } = L, D = L.AF_DATA;
  if (o.pool) L.AF_POP.C.POOL = o.pool;
  const at = o.at || AF.pad(1, 'P'), lv = o.levels || [12], n0 = L.AF_POP.floorOf(L.AF_POP.level(lv));
  const st = ctx.st = { lowFx: false, dlv: lv[0], af: null, dun: { seen: {} } }; st.af = AF.save.clean(o.save);
  let clock = o.clock != null ? o.clock : 5e6; AF.clock.reset(0); AF.clock.bind(() => clock);
  const me = { x: at.x, y: at.y, r: 0.3, z: 0, hp: 1e9, inv: 0, dead: false, ride: null }, g = { t: 0, zoom: 1, kills: 0, xp: 0, coins: 0, jLand: 0 }, cam = { x: at.x, y: at.y };
  const mons = [], zones = [], eshots = [], picks = [], timers = [], hurts = [], texts = [], F = Object.assign(floorDef(n0), { forest: { L: L.AF_POP.level(lv), n: n0, start: { x: at.x, y: at.y }, z: at.z || 0 } });
  const party = lv.map((v, i) => ({ p: { dlv: v, name: 'P' + i }, ST: { hp: 100 + 12 * v, atk: 8 + 1.6 * v }, hp: 100, down: false }));
  const MW = D.MW, MH = D.MH, flow = new Int16Array(MW * MH).fill(9999);
  const E = { L, AF, D, st, me, g, cam, mons, zones, eshots, hurts, texts, F, party, inv: 0, kills: [], coins: 0 };
  let FR = null;
  const hyp = Math.hypot, MON = ctx.MON, DunAI = ctx.DunAI;
  const moveEnt = (e, dx, dy, mode) => FR.move(e, dx, dy, mode == null ? e.mv || 0 : mode);
  const los = (x0, y0, x1, y1) => FR.los(x0, y0, x1, y1);
  function spawnMon(type, x, y, q) { const Dm = MON[type]; if (!Dm) throw new Error('no MON ' + type);
    const m = Object.assign({ type, x, y, r: Dm.r, hp: Dm.hp * F.hpMul * F.monHp, spd: Dm.spd, dmg: Dm.dmg * F.dmgMul * F.monDmg * 1.25, xp: Dm.xp * (1 + 0.15 * F.k) * 0.65, color: Dm.color, t: 0, cd: 1 + ctx.Math.random() * 1.5, atkCd: 0, aggro: false, flash: 0, burn: 0, chill: 0, freeze: 0, stun: 0, kbx: 0, kby: 0, state: 'move', st: 0, mv: Dm.fly ? 1 : 0, z: 0, face: 1, ph: 0 }, q || {});
    m.maxhp = m.hp; mons.push(m); return m; }
  function aggroPack(m) { m.aggro = true; if (m.pack != null && m.pack >= 0) for (const q of mons) if (!q.aggro && q.pack === m.pack && hyp(q.x - m.x, q.y - m.y) < 11) q.aggro = true; }
  function killMon(m, big, how) { if (m.dead) return; m.dead = true; g.kills++; if (FR.onKill && m.af && FR.onKill(m, big, how)) return; g.xp += m.xp; E.kills.push({ type: m.type, xp: m.xp, slot: m.af && m.af.slot }); }
  function hitMon(m, dmg, q) { if (!m || m.dead) return 0; if (!FR.canHit(m, q)) return 0; q = q || {}; if (m.guardFn && !q.dot) dmg *= m.guardFn(m, q); m.hp -= dmg; if (!m.aggro && !q.noAggro) aggroPack(m); if (q.stun) m.stun = Math.max(m.stun, q.stun); if (m.hp <= 0) killMon(m, false); return dmg; }
  function hurtPet(d, src, q) { if (me.dead) return false; if (!FR.canHurt(src, q)) return false; if (q && q.ground && !q.air && me.z > 0.2) return false; if (me.inv > 0) return false; me.hp -= d; me.inv = E.inv; hurts.push({ t: g.t, d, src, o: q || null, x: me.x, y: me.y }); return true; }
  const angTo = (a, b) => { let d = b - a; while (d > Math.PI) d -= 6.283; while (d < -Math.PI) d += 6.283; return d; };
  const inLine = (x, y, a, len, w) => { const rx = me.x - x, ry = me.y - y, al = rx * Math.cos(a) + ry * Math.sin(a), of = Math.abs(-rx * Math.sin(a) + ry * Math.cos(a)); return al > -me.r && al < len + me.r && of < w / 2 + me.r; };
  const inCone = (x, y, a, len, spread) => { const d = hyp(me.x - x, me.y - y); if (d > len + me.r) return false; return Math.abs(angTo(a, Math.atan2(me.y - y, me.x - x))) < spread + me.r / Math.max(0.5, d); };
  const warn = q => zones.push(Object.assign({ kind: 'warn', own: 'enemy', color: '#FF4D6D', born: g.t }, q));
  const noop = () => {};
  const XA = { F, me, g, mons, eshots, zones, sfx: {}, moveEnt, blocked: (x, y, r, mode) => FR.blocked(x, y, r, mode), los, warn, zone: q => zones.push(Object.assign({ born: g.t }, q)), inLine, inCone, hurtPet, spawnMon, after: (t, f) => timers.push({ t, f }), part: noop, text: (x, y, s) => texts.push({ t: g.t, s }), boom: noop, sparks: noop, ring: noop, shake: noop, light: noop, slash: noop, drop: noop };
  const X = Object.assign({}, XA, { M: { start: { x: at.x, y: at.y } }, st, cam, picks, ai: XA, TS: () => 47, W: () => (o.view ? o.view[0] : 390), H: () => (o.view ? o.view[1] : 844), SK: () => 1, Tz: () => 47, sx: x => (x - cam.x) * 47 + 195, sy: y => (y - cam.y) * 47 + 422, warmView: noop,
    aggroPack, hitMon, killMon, gainXP: n => { g.xp += n; }, flowAt: (x, y) => flow[Math.floor(y) * MW + Math.floor(x)], party: () => party, partyCur: () => 0, hitstop: noop });
  if (o.tune) o.tune(X, XA, E, { mons, F });   /* (AF-int) more of the engine for a test of every module together */
  /* (30t) as in 20b: the stage is made while the engine still is, and what asks for the view (Tz, SK, sx, sy) throws until then: a module that needs it at make or start time dies here as it does in the game */
  let ready = false; for (const k of ['Tz', 'SK', 'sx', 'sy']) { const f = X[k]; X[k] = v => { if (!ready) { E.early.push(k); throw new ReferenceError(k + ' before initialization'); } return f(v); }; } E.early = [];
  require('./_forest-stage-names').strict(X, ['st'].concat(o.own || [])); require('./_forest-stage-names').strict({ ai: XA }); FR = E.FR = AF.game.create(X); ready = true; E.X = X; E.XA = XA; E.W = FR.made.world; E.pop = FR.made.pop; E.species = FR.made.species; E.hunt = FR.made.hunt || null;
  E.again = () => { ready = false; FR = E.FR = AF.game.create(X); ready = true; E.W = FR.made.world; E.pop = FR.made.pop; E.species = FR.made.species; E.hunt = FR.made.hunt || null; return FR; };   /* (AF-int) another visit on the same page */
  E.hitMon = hitMon; E.killMon = killMon; E.aggroPack = aggroPack; E.setClock = t => { clock = t; }; E.clock = () => clock;
  let flowT = 0;
  /* one frame of the stand-in engine: the stage module, then every monster as 20b's updMon does, then the zones */
  E.frame = dt => { dt = dt || 1 / 60; g.t += dt; clock += dt * 1000; cam.x = me.x; cam.y = me.y; me.inv = Math.max(0, me.inv - dt);
    flowT -= dt; if (flowT <= 0) { flowT = 0.25; FR.flow(flow); }
    FR.update(dt);
    for (let i = timers.length - 1; i >= 0; i--) { timers[i].t -= dt; if (timers[i].t <= 0) { const f = timers[i].f; timers.splice(i, 1); f(); } }
    for (const m of mons.slice()) { if (m.dead) continue; m.t += dt; m.ph = (m.ph + dt * 1.6) % 1; m.atkCd = Math.max(0, m.atkCd - dt); m.chill = Math.max(0, m.chill - dt); m.freeze = Math.max(0, m.freeze - dt); m.stun = Math.max(0, m.stun - dt);
      const held = m.freeze > 0 || m.stun > 0, slow = m.chill > 0 ? 0.55 : 1, dx = me.x - m.x, dy = me.y - m.y, d = hyp(dx, dy) || 0.001;
      if (m.af && m.af.kind === 'boss') { FR.boss(m, dt); continue; }   /* (AF-int) 20b's updBoss */
      if (!m.aggro) { FR.idle(m, dt, d); continue; }
      if (held) continue; m.cd -= dt * slow; let losC = null; const x0 = m.x, y0 = m.y;
      const A = { dt: dt * slow, dx, dy, d, a: Math.atan2(dy, dx), ux: dx / d, uy: dy / d, sp: m.spd, los: () => (losC == null ? (losC = los(m.x, m.y, me.x, me.y)) : losC), steer: spd => { moveEnt(m, dx / d * spd * dt * slow, dy / d * spd * dt * slow); m.face = dx >= 0 ? 1 : -1; } };
      const ai = DunAI.mon[m.type]; if (ai) ai(m, A, XA); m.moved = hyp(m.x - x0, m.y - y0) > 0.001;
      if (m.atkCd <= 0 && d < m.r + me.r + 0.05 && !(m.z > 0.3)) { if (hurtPet(m.dmg, m)) hurts[hurts.length - 1].contact = true; m.atkCd = 0.9; }
      m.face = dx >= 0 ? 1 : -1; }
    for (const z of zones.slice()) { z.life -= dt; if (z.kind === 'warn' && z.life <= 0 && z.fn) z.fn(); }
    for (let i = zones.length - 1; i >= 0; i--) if (zones[i].life <= 0) zones.splice(i, 1);
    for (let i = mons.length - 1; i >= 0; i--) if (mons[i].dead) mons.splice(i, 1); };
  E.run = (secs, each) => { const n = Math.round(secs * 60); for (let i = 0; i < n; i++) { E.frame(1 / 60); if (each && each(i) === false) break; } };
  E.goto = (x, y, z) => { E.W.place(me, x, y, z); cam.x = x; cam.y = y; E.W.slow(); };
  return E;
}
module.exports = { load, rig, world, floorDef, seeded };
