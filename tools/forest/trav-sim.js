// (AF-trav, W2) The Ancient Forest's world in node, with the pet's real mover: the world module itself (src/js/30d-forest-world.js:
// its step rule, its hop rule `air`, its touch-down `land`, its fall rule) loaded in a vm and driven by the engine's own hop
// arithmetic (20b jumpStart / jumpHop / jumpTick, copied here number for number: JHOP, the walk speed, one move then one jump
// tick a frame). The course author (tools/forest/courses-make.js) proves every hop with it before it writes a tile, and the node
// tests prove the baked courses with it; the browser tests then repeat the same traversals in the game.
//   const S = require('./trav-sim').open({ terrain: '/path/30c.js' | undefined, r: 0.3, trav: true (the traverse module too, with the game's own JUMP) });
//   S.T (decoded terrain), S.world, S.me, S.place(x, y, zMetres), S.frame(mx, my), S.jump() -> bool, S.run(...)
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..', '..'), rd = f => fs.readFileSync(path.join(ROOT, 'src/js', f), 'utf8');
const JHOP = { dur: 0.55, h: 1.0, dur2: 0.62, h2: 1.55 }, SPD = 4.3, DT = 1 / 60;
let CORE = null;
function core(terrainFile, trav) {
  // one context a terrain file: AF_DATA, AF, AF_TERRAIN, AF.terrain and the world's factory
  if (CORE && CORE.file === (terrainFile || '') && CORE.trav === !!trav) return CORE;
  const ctx = { console, performance: { now: () => Date.now() }, Math, clamp: (v, a, b) => (v < a ? a : v > b ? b : v), lerp: (a, b, t) => a + (b - a) * t };
  vm.createContext(ctx);
  const ter = terrainFile ? fs.readFileSync(terrainFile, 'utf8') : rd('30c-forest-terrain.js');
  vm.runInContext(rd('30a-forest-data.js') + '\n' + rd('30b-forest-core.js') + '\n' + ter + '\n' + rd('30d-forest-world.js') + (trav ? '\nvar arc = { keys: {}, game: null };\n' + rd('20b4j-jump.js') + '\n' + rd('30e-forest-traverse.js') + '\n' + rd('30e2-forest-traps.js') + '\n;this.JUMP = JUMP; this.AF_TRAV = AF_TRAV; this.AF_COURSE_DATA = AF_COURSE_DATA;' : '') + '\n;this.AF = AF; this.AF_TERRAIN = AF_TERRAIN;', ctx);
  CORE = { file: terrainFile || '', trav: !!trav, ctx, AF: ctx.AF }; return CORE;
}
function open(o) {
  o = o || {};
  const C = core(o.terrain, o.trav), AF = C.AF, events = [];
  const me = { x: 0, y: 0, z: 0, r: o.r || 0.3, vx: 0, vy: 0, jump: null, ride: null, dead: false, inv: 0, hp: 100 }, g = { t: 0, zoom: 1, jLand: 0, petK: 1 };
  const X = { me, g, zones: [], F: { forest: {} }, M: { start: { x: 0, y: 0 } }, part() {}, shake() {}, sfx: {}, cam: { x: 0, y: 0 }, TS: () => 47, SK: () => 1, W: () => 390, H: () => 844, warmView() {}, sx: x => x, sy: y => y, Tz: () => 47, ring() {}, sparks() {}, text() {}, mons: [], vehOn: () => false, ST: () => ({ hp: 230, base: { hp: 200 } }), breakables: [], hits: [], monHits: [],
    get mods() { return g.mvMods || {}; } /* (the engine's own table of speed modifiers, which a stage writes itself: mvMod is not offered to it) */, breakable(b) { b.broken = false; X.breakables.push(b); return b; }, propBody() {}, hitMon(m, d) { X.monHits.push([m, d]); m.hp -= d; },
    // (the engine's hurtPet as far as a trap can meet it: ground harm under a jump, a roll, invulnerability, a ride)
    hurtPet(d, src, q) { if (me.dead || (q && q.ground && me.jump && me.jump.z > 0.2) || me.dodge || me.inv > 0 || me.ride) return false; me.hp -= d; me.inv = 0.55; X.hits.push(d); return true; } };
  // the factory AF.mod('world', ...) registered: build it alone
  require('../../tests/_forest-stage-names').strict(X, ['breakables', 'hits', 'monHits', 'mods']); const made = AF.make(X), world = made.world, T = world.T;
  AF.on('af:fall', e => events.push(['fall', e])); AF.on('af:recover', e => events.push(['recover', e]));
  const E = world.engine, trav = made.traverse || null, JUMP = C.ctx.JUMP; let slowT = 0;
  if (trav) { JUMP.reset(); C.ctx.arc.game = { key(k, on) { if (k === 'jump' && on) S.press(); } }; }
  const S = { AF, T, X, made, trav, JUMP, ctx: C.ctx, world, me, g, events, JHOP, SPD, DT, stats: { hops: 0, doubles: 0 },
    place(x, y, z) { me.jump = null; me.ride = null; me.z = 0; me.vx = me.vy = 0; world.place(me, x, y, z); events.length = 0; return me; },
    zOf: () => world.zOf(me),
    // the engine's jumpHop: a hop from the ground, a double jump once in a hop (no third: SMASH is not a traversal)
    jump() { const J0 = me.jump;
      if (J0 && J0.kind === 'hop' && !J0.dbl) { if (me.ride) return false; me.jump = { kind: 'hop', dbl: true, t: 0, dur: JHOP.dur2, h: JHOP.h2, z: J0.z, z0: J0.z, z1: 0 }; S.stats.doubles++; return true; }
      if (J0 || me.ride || me.dead || (me.z || 0) > 0.01) return false;
      me.jump = { kind: 'hop', t: 0, dur: JHOP.dur, h: JHOP.h, z: 0, z0: 0, z1: 0 }; S.stats.hops++; return true; },
    // the Jump button: a live offer takes the press, else a hop (20b jumpPress)
    press() { if (JUMP && JUMP.ctx()) return JUMP.press(); return S.jump(); },
    hold(on) { C.ctx.arc.keys.jump = !!on; },
    // one engine frame: the stick's direction (unit or zero), the walk branch, then jumpTick, then the world's own update
    frame(mx, my, dt) { dt = dt || DT; const mm = Math.hypot(mx, my); if (mm > 1) { mx /= mm; my /= mm; }
      g.t += dt; if (trav) { JUMP.tick(); trav.update(dt); }
      { let k = 1; for (const q in X.mods) k *= X.mods[q]; mx *= k; my *= k; } if (mx || my) { me.ax = mx; me.ay = my; }
      if (me.dodge) { me.dodge.t += dt; if (me.dodge.t >= me.dodge.dur) me.dodge = null; }
      if (me.ride) { me.vx = me.vy = 0; } else if (!me.dead) { me.vx = mx * SPD; me.vy = my * SPD; S.blocked = E.move(me, me.vx * dt, me.vy * dt, E.petMode()); }
      const J = me.jump;
      if (J) { if (me.ride || me.dead) { me.jump = null; if (!me.ride) me.z = 0; }
        else { J.t += dt; const u = Math.min(1, Math.max(0, J.t / J.dur)); J.z = J.z0 + (J.z1 - J.z0) * u + J.h * 4 * u * (1 - u); me.z = J.z; E.air(J, u);
          if (u >= 1) { me.jump = null; me.z = J.z1; S.landed = E.land(J) ? 'fall' : 'stand'; } } }
      if (world.update) world.update(dt); slowT += dt; if (slowT >= 0.2) { slowT = 0; world._dbg.noteFoothold(); if (trav) trav.slow(); }
      if (me.inv > 0) me.inv -= dt; },
    // run toward (tx, ty) until within eps or n frames; returns frames used (or -1)
    walkTo(tx, ty, n, eps) { eps = eps || 0.12; for (let i = 0; i < (n || 600); i++) { const dx = tx - me.x, dy = ty - me.y, d = Math.hypot(dx, dy); if (d < eps) return i; S.frame(dx / d, dy / d); } return -1; },
    idle(n) { for (let i = 0; i < n; i++) S.frame(0, 0); },
  };
  if (trav) { trav.start(); }
  return S;
}
module.exports = { open, core, JHOP, SPD, DT };
