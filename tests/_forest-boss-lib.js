// (AF-boss) Ancient Forest: what the mini-boss node tests share. No browser: AF_BOSS (the move runner, src/js/30g-forest-bosses.js)
// is pure, and the module `bosses` runs here on a stand-in engine beside the REAL hunt director (30h, 30h2).
//   load(files)        the survey, the core, the bosses (and the director) evaluated in one scope, as the build does
//   field(spec, o)     one runner on a free plane: a body, a target, a grid of standing victims, every blow logged
//   stage(o)           the module on a stand-in engine (monsters, the pet, hitMon / hurtPet with the engine's rules that matter
//                      here) with the real director on a clock the test owns: step(seconds) is the game's frame loop
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const BOSS_FILES = fs.readdirSync(path.join(ROOT, 'src/js')).filter(f => /^30g\d*a?-forest-.*\.js$/.test(f)).sort();      // (the models too, 30g1a .. 30g7a: the rules of Raku, Cantor and Vesperax read the moment of each blow from them)
const BASE = ['30a-forest-data.js', '30b-forest-core.js'], HUNT = ['30h-forest-hunt.js', '30h2-forest-trails.js'];
/* (o.world of stage(): load(true, null, true) adds the REAL ground, 30c and 30d, with the few names 30d expects around it) */
const GROUND = () => ({ performance, BIOMES: {}, BIOME_ORDER: ['halls'], DARK_COL: {}, clamp: (v, a, b) => Math.max(a, Math.min(b, v)), lerp: (a, b, t) => a + (b - a) * t, reduceMotion: false, st: { lowFx: false } });
function load(withHunt, extra, ground) {
  const files = BASE.concat(ground ? ['30c-forest-terrain.js', '30d-forest-world.js'] : [], BOSS_FILES, withHunt ? HUNT : []); if (ground) extra = Object.assign(GROUND(), extra || {});
  const src = `(() => { 'use strict';\n${files.map(rd).join('\n')}\nreturn { AF, AF_DATA, AF_BOSS, AF_HUNT: typeof AF_HUNT !== 'undefined' ? AF_HUNT : null }; })()`;
  return vm.runInNewContext(src, Object.assign({ console }, extra || {}), { filename: 'forest-boss-bundle.js' });
}
/* a runner alone: the body at the origin facing +x, free ground, a target, victims that stand where they are put */
function field(L, id, o) {
  o = o || {}; const B = L.AF_BOSS, spec = B.of(id), S = B.S;
  const F = { t: 0, log: [], fx: [], late: !!o.late, wallAt: o.wallAt == null ? Infinity : o.wallAt, floorOk: () => true, victims: [], pulls: 0 };
  const b = F.b = { x: 0, y: 0, a: 0, r: spec.r }, tgt = F.tgt = { x: (o.d != null ? o.d : 8) * S, y: 0, r: 0.3 };
  let moved = 0;
  const env = {
    now: () => F.t, dmg: () => (o.dmg != null ? o.dmg : 100), late: () => F.late, reach: () => (o.reach ? o.reach() : true), floor: () => ({ fl: 0, afq: 0 }),
    victims: () => F.victims, level: v => F.floorOk(v),
    hurt: (v, dmg, c, sub) => { const ok = !(sub.ground && v.air); F.log.push({ t: F.t, ta: c.t - c.M.w, key: v.key, g: sub.g, dmg, ok, ix: c.ix, x: v.x, y: v.y }); return ok; },
    step: (bb, dx, dy) => { const d = Math.hypot(dx, dy); if (moved + d > F.wallAt * S) { const k = Math.max(0, F.wallAt * S - moved) / (d || 1); bb.x += dx * k; bb.y += dy * k; moved = F.wallAt * S; return true; } bb.x += dx; bb.y += dy; moved += d; return false; },
    push: (v, a, d) => { F.fx.push(['push', v.key, a, d]); }, pull: (v, x, y, d) => { F.pulls++; if (v.free) { const l = Math.hypot(x - v.x, y - v.y); if (l > 0.3) { v.x += (x - v.x) / l * d; v.y += (y - v.y) / l * d; } } },
    fx: (k, c) => { F.fx.push([k, c && c.ix, F.t]); }, miss: c => { F.fx.push(['miss', c.key, F.t]); },
  };
  F.env = env; F.R = B.runner(spec, b, env); F.spec = spec; F.S = S;
  F.vic = (key, xm, ym, x) => { const v = Object.assign({ key, ref: key === 'tgt' ? tgt : {}, x: xm * S, y: ym * S, r: 0.3 }, x || {}); F.victims.push(v); return v; };
  /* run for s seconds in steps of dt, the target as the pet; each(F) may act between steps */
  F.run = (s, dt, each, noTgt) => { dt = dt || 1 / 120; const n = Math.round(s / dt); for (let i = 0; i < n; i++) { F.t += dt; if (each) each(F, dt); F.R.tick(dt, noTgt ? null : tgt); } };
  /* a point of a cast's own frame (metres) in the world (tiles) */
  F.at = (c, x, y) => [c.px(x, y), c.py(x, y)];
  return F;
}

/* the module on a stand-in engine, beside the real director */
function stage(o) {
  o = o || {}; const L = o.L || load(true), AF = L.AF, D = L.AF_DATA;
  let now = o.t0 != null ? o.t0 : 1000;
  AF.clock.reset(0); AF.clock.bind(() => now);
  const P1 = AF.pad(1, 'P');
  const me = { x: P1.x, y: P1.y, r: 0.3, hp: 1e9, dead: false, air: false, fl: 0 }, g = { t: 0, stopT: 0, cineT: 0 }, mons = [];
  const T = { L, AF, D, me, g, mons, hurts: [], hits: [], events: [], kills: [], now: () => now };
  const st = { af: AF.save.clean(o.save ? JSON.parse(o.save) : undefined) };
  const X = { me, g, mons, st, F: { forest: { L: o.level || 10 } },
    makeBoss: (kind, q) => ({ type: 'boss', boss: kind.id, bk: kind, lesser: !!q.lesser, mini: true, bname: q.name, x: 0, y: 0, r: kind.r * 0.9, hp: 1000, maxhp: 1000, dmg: 1, xp: 1, stun: 0, freeze: 0, flash: 0, dead: false, aggro: false }),
    /* the engine's hitMon, as far as a boss body goes: a boss shrugs most of a stun, health falls, at zero it is killed once */
    hitMon(m, dmg, q) { if (!m || m.dead) return 0; q = q || {}; m.hp -= dmg; T.hits.push({ id: m.af && m.af.actor, dmg, src: q.src || 'normal', t: g.t }); if (q.stun) m.stun = Math.max(m.stun, q.stun * 0.25); if (m.hp <= 0) { m.dead = true; T.kills.push(m.af.actor); T.made.bosses.engine.onKill(m, false, ''); } return dmg; },
    hurtPet(d, src, q) { if (me.dead) return false; if (q && q.ground && me.air) return false; T.hurts.push({ d, by: src && src.af && src.af.actor, t: g.t, x: me.x, y: me.y, ground: !!(q && q.ground) }); return true; },
    moveEnt(e, dx, dy, mode) { if (T.made && T.made.world) return T.made.world.engine.move(e, dx, dy, mode || 0); e.x += dx; e.y += dy; return false; }, push() {}, jumpAir: () => me.air,
    sx: x => x, sy: y => y, Tz: () => 32, W: () => 390, H: () => 844, TS: () => 32, SK: () => 1, zones: [], cam: { x: me.x, y: me.y }, M: { start: { x: me.x, y: me.y } }, part() {}, shake() {}, sfx: {}, warmView() {} };
  /* W8's camp, as a stub when asked: a protected circle (where a chase stops) */
  if (o.camp) { const k = o.camp; AF.mod('camp', () => ({ protect: (x, y) => Math.hypot(x - k.x, y - k.y) < k.r })); } else AF.mod('camp', () => ({}));
  AF.scope.open();
  T.off = AF.on; for (const n of ['af:boss:hit', 'af:boss:stagger', 'af:boss:dead', 'af:boss:cast', 'af:hunt:flee', 'af:hunt:threshold', 'af:hunt:dead', 'af:hunt:clash:start', 'af:hunt:clash:cast', 'af:hunt:clash:exchange', 'af:hunt:clash:end', 'af:hunt:yield', 'af:hunt:enter', 'af:hunt:cross', 'af:hunt:spawn', 'af:hunt:hit', 'af:hunt:clash:score', 'af:hunt:rediscover'])
    AF.on(n, p => T.events.push([n, Object.assign({}, p), now, g.t]));
  require('./_forest-stage-names').strict(X, ['st']); const made = T.made = AF.make(X); T.X = X; T.B = made.bosses; T.H = made.hunt; T.st = st;
  for (const k of AF.ORDER) if (made[k] && made[k].start && (k !== 'hunt' || o.enter !== false)) made[k].start();
  let acc = 0;
  /* the frame loop: the director's tick, the 5 Hz pass (the bodies come and go by distance), every body's own frame */
  T.step = (s, each, dt) => { dt = dt || 1 / 60; const n = Math.round(s / dt); for (let i = 0; i < n; i++) { g.t += dt; now += dt * 1000; if (each) each(T, dt);
    for (const k of AF.ORDER) if (made[k] && made[k].update) made[k].update(dt);
    acc += dt; if (acc >= 0.2) { for (const k of AF.ORDER) if (made[k] && made[k].slow) made[k].slow(acc); acc = 0; }
    for (const m of mons.slice()) if (!m.dead) made.bosses.engine.boss(m, dt); } };
  T.away = ms => { now += ms; T.H.tick(); };                       // time passes with nobody looking
  T.ev = name => T.events.filter(e => e[0] === name).map(e => e[1]);
  T.id = sp => { const a = T.H.roster().find(x => x.key === sp); return a ? a.id : null; };
  T.near = (id, dx, dy) => { const p = T.H.pos(id); me.x = p.x + (dx == null ? 5 : dx); me.y = p.y + (dy || 0); };
  T.save = () => JSON.stringify(st.af);
  T.close = () => { for (const k of AF.ORDER.slice().reverse()) if (made[k] && made[k].destroy) made[k].destroy(); AF.scope.close(); };
  return T;
}
module.exports = { load, field, stage, ROOT, BOSS_FILES };
