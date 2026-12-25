/* ---------- DUN_GUARDS: three beasts of the desert's own at the gates of Rift 3, the Mouth Beneath the Dunes (vNEXT HD) ----------
   The dungeons' lesser bosses, Rift-touched Cocopets, give their places to
       road     the Buried Road         Sand (sandpet)   -> Ashkar    the Buried Bell-Scale, a pangolin of engraved tablets that ring (349b, 349c)
       flats    the Rust Flats          Echo (echopet)   -> Cymbrel   the Red Echo, a frilled lizard whose frill is panes of rose crystal (349d, 349e)
       barrows  the Moonlit Barrows     Jaw (jawpet)     -> Morrow    the Barrow Jackal of bone, linen and green soul fire (349f, 349g)
   None of them is one of the forest's seven: AF_BOSS.guest, as Pavonis (339b). What the old ones did is remembered: burrowing and spouts; echoes called and a scream in a cone; rows of
   bone spikes and a lunging bite. Everything a guard is and does at a gate is 31b10's (the adapter, moves, ground, scale, effects, voice, words, fall), how he is stood there is 339's way:
   riftFight (20m) has made the lesser boss, EVIL_MINI (20zz9) arms him (post, waking, leash, plate, the seal, his fall), the beast takes over what he does and how he looks.
   ONE LINE A GUARD in LINES: take one away and the old one is back.
   HIS NUMBERS   life: of the old one's health, hard: of his blow's unit, by level 30, the level recommended here (tests/_dunhd-guards.js holds them to it). This rift doubles every foe's health
     and blow at the last (20r monHpK, miniHpK, foeDmgK: 2; the Garden does not): counted in, what LANDS on a bare level 30 pet is 43 to 50 % for a full ordinary move and about 65 % for the
     sixth (under 60 % of his health), as at the Garden's gates; the old guards' hardest took 36 to 57 %. Health: half as much again as a pack leader's.
   Without WebGL2, with window.__HD = 0 or without the forest's files: the old lesser bosses, whole.
   Tests: tests/_dunhd-guards.js (node), tests/_dunhd-guards-play.js (the game). ---------- */
/* what the three rules files share: metres and local angles, as in 30g */
const DUN_G = (() => { const S = typeof AF_BOSS !== 'undefined' ? AF_BOSS.S : 0.5, hyp = Math.hypot, cl = (v, a, b) => (v < a ? a : v > b ? b : v), lerp = (a, b, u) => a + (b - a) * u, ss = (a, b, x) => { const u = cl((x - a) / (b - a), 0, 1); return u * u * (3 - 2 * u); }, hash = n => { const s = Math.sin(n * 127.1 + 311.7) * 43758.5453; return s - Math.floor(s); };
  return { S, hyp, cl, lerp, ss, hash, R: Math.PI / 180, side: c => (c.side < 0 ? -1 : 1),
    /* the way a beast can go is measured by its own mover: eight times a second while it turns, and once more as the aim locks */
    due(c) { const go = c.wayT == null || c.t - c.wayT > 0.12 || c.t >= c.M.w - AF_BOSS.C.COMMIT; if (go) c.wayT = c.t; return go; },
    /* a point of the cast's frame drawn in towards (ax, ay) until it stands on the floor the cast sees */
    onto(c, x, y, ax, ay) { for (let i = 0; i < 7; i++) { const u = i / 8, px = lerp(x, ax, u), py = lerp(y, ay, u); if (!c.stand || c.stand(px, py)) return [px, py]; } return [lerp(x, ax, 0.8), lerp(y, ay, 0.8)]; },
    /* how far the body gets from one local point towards another (metres in, metres out) */
    way(c, env, x0, y0, x1, y1, pad) { if (!env || !env.way) return [x1, y1]; const p = env.way(c.b, c.px(x0, y0), c.py(x0, y0), c.px(x1, y1), c.py(x1, y1), pad == null ? 0.15 : pad); return c.loc(p[0], p[1]); },
    lane(c, a, b, w) { const dx = b[0] - a[0], dy = b[1] - a[1]; return c.lane(a[0], a[1], Math.atan2(dy, dx), hyp(dx, dy), w); },
    /* a piece `l` metres long that runs from a to b */
    along(c, a, b, w, u, l) { const dx = b[0] - a[0], dy = b[1] - a[1], L = hyp(dx, dy), x0 = cl(u * (L + l) - l, 0, Math.max(0, L - 0.05)), x1 = cl(u * (L + l), 0.05, L), t = Math.atan2(dy, dx); return c.lane(a[0] + Math.cos(t) * x0, a[1] + Math.sin(t) * x0, t, Math.max(0.05, x1 - x0), w); },
    /* the body taken to a local point (metres), by its own mover; true: it stood in its way */
    go(c, env, x, y) { const b = c.b, dx = c.px(x, y) - b.x, dy = c.py(x, y) - b.y, n = Math.ceil(hyp(dx, dy) / 0.1); for (let i = 0; i < n; i++) env.step(b, dx / n, dy / n); return n > 0 && hyp(c.px(x, y) - b.x, c.py(x, y) - b.y) > 0.5; } }; })();
var DUN_GUARDS = (() => {
  const G = typeof BEL_GUARDS !== 'undefined' ? BEL_GUARDS : null; if (!G || !G.add) return null;
  const LINES = {
    road: { id: 'ashkar', nm: { name: 'Ashkar the Buried Bell-Scale', short: 'Ashkar', core: '#FFE9B8', cry: ['Hrrmm...', 'Dnnng...', 'Donnnng!'] }, sub: 'A road of engraved tablets has curled up before the gate, and every one of them is a bell', need: { 2: 2, 3: 4 }, lock: {}, band: 0, life: 0.29, hard: 0.90 },
    flats: { id: 'cymbrel', nm: { name: 'Cymbrel the Red Echo', short: 'Cymbrel', core: '#FFE3F0', cry: ['Krrrr...', 'Eeee-i!', 'Eeeeeee-iii!'] }, sub: 'She opens a sun of rose crystal at the gate, and the whole flat answers', need: {}, lock: {}, band: 0, life: 0.265, hard: 0.98 },
    barrows: { id: 'morrow', nm: { name: 'Morrow the Barrow Jackal', short: 'Morrow', core: '#D8FFC8', cry: ['Hhhhh...', 'Ow-ooo...', 'Aw-oooooo!'] }, sub: 'He has carried the last lantern of the graves to the gate and lets nobody by', need: {}, lock: {}, band: 0, life: 0.22, hard: 0.80 },
  }, KEY = { 0: 'road', 3: 'flats', 6: 'barrows' }, OLD = { sandpet: 'road', echopet: 'flats', jawpet: 'barrows' };
  G.add(LINES); const KEYS = Object.keys(LINES), nameOf = key => LINES[key].nm;
  const EM = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } }, SPEC = {};
  /* the words and colours he is armed with */
  function specOf(E, key) { const L = LINES[key], N = L.nm, col = typeof AF_BOSS !== 'undefined' && AF_BOSS.of(L.id) ? AF_BOSS.of(L.id).col : { bar: '#F0A93A', body: '#7A5230' }; if (!SPEC[key]) SPEC[key] = E.specOf({ el: 'dark', seed: 1311 + KEYS.indexOf(key) * 97, name: N.name, short: N.short, sub: L.sub, hp: 1, dmg: 1, r: 1.2, spd: 2, palette: { tint: '#2A1A1E', tintK: 0.8, pal: {}, col: col.bar, glow: col.body, core: N.core } }); return SPEC[key]; }
  /* the ground in front of the gate is kept open (339): rocks, bones, crystals and graves stay all round it. What must stay (a machine, a box to break) is not in this list */
  const STANDS = /^(dunerock|bones|ribarch|jawtooth|menhir|sanddrift|mesarock|pinkcrystal|crystalout|claypillar|relic|tumbleweed|nightrock|gravestone|bonecairn|skullpile|glowshroom|deadtree|deadshrub|cactus|palm)$/;
  function glade(X, g) { const M = X.M; for (const q of X.props || []) { if (q.broken || !STANDS.test(q.kind)) continue; const dx = (q.x - g.x) / 5.2, dy = (q.y - g.y - 2.6) / 4.6; if (dx * dx + dy * dy < 1) { q.broken = true; if (M.G[q.k] != null) M.G[q.k] = T_FLOOR; if (M.props && M.props.delete) M.props.delete(q.k); } } }
  /* the stage is made, its door is set. -> what runs and draws the guard, or null (the old one stays as he is) */
  function place(X, self, H) {
    const S = self.S || {}, key = OLD[S.mini], E = EM(), ex = H.exit && H.exit(); if (!key || !E || !E.arm || !E.layer || !ex || !G.dress(key)) return null;
    const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini); if (!m) return null;
    glade(X, ex); const gate = { x: ex.x, y: ex.y }, p = G.post(X, key, gate) || X.freeSpot(gate.x, gate.y + G.C.POST, 0.9) || { x: m.x, y: m.y };
    E.arm(X, m, specOf(E, key), { keep: true, gate, home: p, sub: LINES[key].sub, wakeR: 8.5, leash: 15 }); G.tune(key, m); m.belGuard = key;
    const C = { layer: E.layer(X) }, b = G.take(X, key, m, C); if (!b) m.belGuard = null;
    /* the goal and the arrow: when the last of the brood is gone, him; when he is gone first, the brood */
    const N = nameOf(key).short; let said = false, G0 = null, downT = 0; const left = () => X.mons.filter(q => !q.dead && !q.boss && !q.optional).length + ((X.g.reserve && X.g.reserve.length) || 0);
    function words() { const md = self.mod; if (!md || G0 || !md.goal) return; G0 = md.goal; const h0 = md.hint; md.goal = () => (self.done || m.dead || left() > 0 ? G0() : `Defeat ${N} to open the gate`); md.hint = () => (h0 && h0()) || (!self.done && !m.dead && left() === 0 ? m : null); }
    words(); return { m, key, b, gate,
      update(dt) { words(); if (!said && !m.dead && !self.done && left() === 0) { said = true; X.banner('THE BROOD IS GONE', `${N} still holds the gate`, LINES[key].nm.core, 2.4, true); } if (m.dead && !self.done && downT >= 0 && (downT += dt) > 2.8) { downT = -1; const k = left(); if (k > 0) X.banner('THE SEAL IS BROKEN', `${k} of the brood still ${k === 1 ? 'roams' : 'roam'}: clear them to open the gate`, LINES[key].nm.core, 2.6, true); } C.layer.update(dt); },
      drawGround(c) { C.layer.drawGround(c); }, drawOver(c) { C.layer.drawOver(c); } }; }
  if (typeof HD !== 'undefined' && HD && HD.use) { const P = G.part(KEY), l0 = P.leave; P.early = true; P.leave = ctx => { l0(ctx); for (const k of KEYS) { const q = AF_BOSS.of(LINES[k].id); if (q && q.leave) q.leave(); } }; HD.use('dunes', 'guards', P); }   // (pictures painted by hand go with the stage too)
  /* every stage of the rift (after 20r2's and 20r3's own layers, which stay as they are): a dungeon's gate gets its guard */
  const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.dunes;
  if (Rf && !Rf.__guards) { Rf.__guards = 1; const e0 = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = (e0 && e0.apply(this, arguments)) || {}; } catch (e) { a = {}; try { console.error('dunes everyStage', e); } catch (q) {} } const S = self.S || {}; if (S.kind !== 'fight' || !X.F.rift || X.F.rift.gate) return a;
    let L = null; try { L = place(X, self, H); } catch (e) { try { console.error('DUN_GUARDS', e); } catch (q) {} } if (!L) return a;
    return Object.assign({}, a, { guard: L, update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); L.drawOver(c); } }); }; }
  return { LINES, KEY, KEYS, OLD, place, ranges: stage => G.ranges(stage, KEY) };
})();
if (typeof window !== 'undefined') window.DUN_GUARDS = DUN_GUARDS;
