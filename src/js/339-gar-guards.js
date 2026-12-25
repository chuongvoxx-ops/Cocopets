/* ---------- GAR_GUARDS: three beasts of the Ancient Forest at the Garden's gates (Rift 2, vNEXT HD) ----------
   The dungeons' lesser bosses, Rift-touched Cocopets, give their places to
       orchard   the Egg Orchard               Briar  -> Vesperax    an orchid mantis among the egg trees
       conserv   the Glassless Conservatory    Dust   -> Raku        he who sat on the Belfry's lift, in the jade moon's light and with a name of the garden
       walks     the Thorn Walks               Root   -> Thornwake   the thorned bison in his own maze
   Everything a beast is and does at a gate is 31b10's (BEL_GUARDS: the adapter, moves, ground, scale, effects, voice, words, fall): this file gives it three lines more,
   and the rift's own way of standing somebody at a gate: riftFight (20m) has made the lesser boss, EVIL_MINI (20zz9) arms him (post, waking, leash, plate, the seal on
   the gate, his fall), the beast takes over what he does and how he looks. ONE LINE A GUARD in LINES: take one away and the old one is back (Raku holds the Belfry's lift too: another beast here is another `id`, name and line in `conserv`).
   HIS NUMBERS   life: of the old one's health, hard: of his blow's unit, by level 20, the level recommended here (`numbers` in tests/_garhd-guards.js holds them to it):
     a pack leader (an elite) here: the milkcap 58,000 health, one charge about 38 % of a level 20 pet's health; the old guards 211,000 to 333,000 health
     a guard has half as much again as the milkcap leader, his full ordinary moves take 33 to 50 %, the sixth (under 60 % of his health) about 60 %.
   THE GATE      shut (20n9d's door reads self.done: every monster and the guard) and sealed (334's web and its egg) until he has fallen; the goal and the arrow name him.
   Without WebGL2, with window.__HD = 0 or without the forest's files: the old lesser bosses, whole. Tests: tests/_garhd-guards.js (node), tests/_belhd-guards-play.js with RIFT=garden. ---------- */
var GAR_GUARDS = (() => {
  const G = typeof BEL_GUARDS !== 'undefined' ? BEL_GUARDS : null; if (!G || !G.add) return null;
  const LINES = {
    orchard: { id: 'vesperax', nm: { name: 'Vesperax', short: 'Vesperax', core: '#FFF0F8', cry: ['Tsss...', 'Skrii!', 'Skriiiii!'] }, sub: 'An orchid mantis has folded herself among the egg trees and waits at the gate', need: { 1: 6 }, lock: { 2: 0.65 }, band: 0, life: 0.40, hard: 1.95 },
    conserv: { id: 'raku', nm: { name: 'Raku the Moon Thief', short: 'Raku', core: '#EAFFF6', cry: ['Hoo...', 'Hoo-ha!', 'Hraaah!'] }, sub: 'The red-handed ape followed the falling stars here and will not share them', need: {}, lock: { 0: 0.45, 5: 0.7 }, band: 0, life: 0.36, hard: 2.05, tint: [0.80, 1.03, 0.97] },
    walks: { id: 'thornwake', nm: { name: 'Thornwake', short: 'Thornwake', core: '#FFF2D0', cry: ['Hrrrm...', 'Hmmmph!', 'Hrrraaaah!'] }, sub: 'A thorned bison has made the maze his pasture and its gate his wall', need: { 0: 6 }, lock: {}, band: 0, life: 0.31, hard: 1.70 },
  }, KEY = { 0: 'orchard', 3: 'conserv', 6: 'walks' }, OLD = { briarpet: 'orchard', dustpet: 'conserv', rootpet: 'walks' };
  G.add(LINES); const KEYS = Object.keys(LINES), nameOf = key => LINES[key].nm;
  const EM = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } }, SPEC = {};
  /* the words and colours he is armed with */
  function specOf(E, key, m) { const L = LINES[key], N = L.nm, col = typeof AF_BOSS !== 'undefined' && AF_BOSS.of(L.id) ? AF_BOSS.of(L.id).col : { bar: '#F04C93', body: '#3A3480' }; if (!SPEC[key]) SPEC[key] = E.specOf({ el: 'dark', seed: 611 + KEYS.indexOf(key) * 97, name: N.name, short: N.short, sub: L.sub, hp: 1, dmg: 1, r: 1.2, spd: 2, palette: { tint: '#241530', tintK: 0.8, pal: {}, col: col.bar, glow: col.body, core: N.core } }); void m; return SPEC[key]; }
  /* 20p everyStage: the stage is made, its door is set. -> what runs and draws the guard, or null (the old one stays as he is) */
  function place(X, self, H) {
    const S = self.S || {}, key = OLD[S.mini], E = EM(), ex = H.exit && H.exit(); if (!key || !E || !E.arm || !E.layer || !ex || !G.dress(key)) return null;
    const m = X.mons.find(q => q && q.boss && q.lesser && !q.dead && q.bk && q.bk.id === S.mini && !q.calMini); if (!m) return null;
    const gate = { x: ex.x, y: ex.y }, p = G.post(X, key, gate) || X.freeSpot(gate.x, gate.y + G.C.POST, 0.9) || { x: m.x, y: m.y };
    E.arm(X, m, specOf(E, key, m), { keep: true, gate, home: p, sub: LINES[key].sub, wakeR: 8.5, leash: 15 }); G.tune(key, m); m.belGuard = key;
    const C = { layer: E.layer(X) }, b = G.take(X, key, m, C); if (!b) { m.belGuard = null; }
    /* the goal and the arrow: when the last of the brood is gone, him; when he is gone first, the brood */
    const N = nameOf(key).short; let said = false, G0 = null, downT = 0; const left = () => X.mons.filter(q => !q.dead && !q.boss && !q.optional).length + ((X.g.reserve && X.g.reserve.length) || 0);
    function words() { const md = self.mod; if (!md || G0 || !md.goal) return; G0 = md.goal; const h0 = md.hint; md.goal = () => (self.done || m.dead || left() > 0 ? G0() : `Defeat ${N} to open the gate`); md.hint = () => (h0 && h0()) || (!self.done && !m.dead && left() === 0 ? m : null); }
    words(); return { m, key, b, gate,
      update(dt) { words(); if (!said && !m.dead && !self.done && left() === 0) { said = true; X.banner('THE BROOD IS GONE', `${N} still holds the gate`, LINES[key].nm.core, 2.4, true); } if (m.dead && !self.done && downT >= 0 && (downT += dt) > 2.8) { downT = -1; const k = left(); if (k > 0) X.banner('THE SEAL IS BROKEN', `${k} of the brood still ${k === 1 ? 'roams' : 'roam'}: clear them to open the gate`, LINES[key].nm.core, 2.6, true); } C.layer.update(dt); },
      drawGround(c) { C.layer.drawGround(c); }, drawOver(c) { C.layer.drawOver(c); } }; }
  if (typeof HD !== 'undefined' && HD && HD.use) HD.use('garden', 'guards', G.part(KEY));
  return { LINES, KEY, KEYS, OLD, place, ranges: stage => G.ranges(stage, KEY) };
})();
if (typeof window !== 'undefined') window.GAR_GUARDS = GAR_GUARDS;
