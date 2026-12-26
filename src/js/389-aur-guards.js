/* ---------- AUR_GUARDS: three beasts of the rift's own at the gates of Rift 5, the Pale Aurora (vNEXT HD) ----------
   The dungeons' lesser bosses, Rift-touched Cocopets, give their places to
       iceberg   the Split Iceberg    Rime (rimepet)       -> Moraine    the Buried Tusk, a woolly colossus half of whom the glacier still holds (389b, 389c)
       stair     the Frozen Stair     Gale (galepet)       -> Collimar   the Dome Crab, a hermit crab in a broken observatory dome (389d, 389e)
       shelter   the Last Shelter     Whiteout (whitepet)  -> Isenhart   the Lantern Hart, a white stag hung with the lanterns of the lost (389f, 389g)
   None of them is one of the forest's seven: AF_BOSS.guest, as Rift 4's three (379). Everything a guard is and does at a gate is 31b10's (the adapter, moves, ground, scale, effects, voice,
   words, fall), how he is stood there is 339's, 349's and 379's way. ONE LINE A GUARD in LINES: take one away and the old one is back.
   HOW A GUARD IS HUNG HERE   two files of his own, nothing else to touch: 389x (rules: AF_BOSS.guest('<id>', {...}, DATA) with the id of his line) and 389y (body: AF_B2.model('<id>',
     { range: 'aurguardN', ... })). Until his rules are there `dress` says no and the old Cocopet stands at that gate; until his body is there his rules draw the plain figure.
     The line's words, `need`, `lock`, `band`, `life` and `hard` are his maker's to set. tests/_aurhd-guards.js tries every guard that has rules, and leaves out one that has none.
   AUR_G   what the three share IS 379's SEP_G (one live body with a slot, near / far, a sheet of small pictures, pose, loose pieces): THE WAY A BOSS FIGHT IS BUILT for a guard. No copy.
   HIS NUMBERS   life: of the old one's health, hard: of his blow's unit. The lead: in all as hard as Rime, Gale and Whiteout are now (20s6 with miniHpK and foeDmgK 2.5; Rime's health was halved for
     the user). So life 1, their health to the point, and hard 2/3: a full ordinary move costs 1.10 to 1.25 of the old unit (Rime's spikes cost 1, the one under the pet 1.3), the sixth 1.5 (his
     slide). tests/_aurhd-guards.js holds them to it. (Rift 4's three stand at 1.5 pack leaders' health and 43 to 50 % of a bare pet: that would be life 0.255 / 0.114 / 0.10, hard 0.44 / 0.44 / 0.40.)
   Without WebGL2, with window.__HD = 0 or without the forest's files: the old lesser bosses, whole.
   Tests: tests/_aurhd-guards.js (node), tests/_aurhd-guards-play.js (the game). ---------- */
const AUR_G = typeof SEP_G !== 'undefined' && SEP_G ? SEP_G : null;

var AUR_GUARDS = (() => {
  const G = typeof BEL_GUARDS !== 'undefined' ? BEL_GUARDS : null; if (!G || !G.add || !AUR_G) return null;
  const LINES = {
    iceberg: { id: 'moraine', nm: { name: 'Moraine the Buried Tusk', short: 'Moraine', core: '#DFFFF2', cry: ['Hrrrmmm...', 'Hooooom...', 'HROOOOOM!'] }, sub: 'The glacier never let go of him, and he has carried it to the gate', need: { 0: 3 }, lock: {}, band: 0, life: 1, hard: 0.667 },
    stair: { id: 'collimar', nm: { name: 'Collimar the Dome Crab', short: 'Collimar', core: '#FFE9C4', cry: ['Tk-tk-tk.', 'Krrrrk...', 'Krrr-RRANG!'] }, sub: 'It has moved into the last dome of the observatory, and still it looks for stars', need: {}, lock: {}, band: 1, life: 1, hard: 0.667 },
    shelter: { id: 'isenhart', nm: { name: 'Isenhart the Lantern Hart', short: 'Isenhart', core: '#FFE6B8', cry: ['Hhhhff...', 'Hroooh...', 'HrooooOOOH!'] }, sub: 'He carries the lantern of everyone the storm has kept, and there is room for one more', need: {}, lock: {}, band: 1, life: 1, hard: 0.667 },
  }, KEY = { 0: 'iceberg', 3: 'stair', 7: 'shelter' }, OLD = { rimepet: 'iceberg', galepet: 'stair', whitepet: 'shelter' };
  G.add(LINES); const KEYS = Object.keys(LINES), nameOf = key => LINES[key].nm;
  const EM = () => { try { return (typeof self !== 'undefined' && self.EVIL_MINI) || null; } catch (e) { return null; } }, SPEC = {};
  /* the words and colours he is armed with */
  function specOf(E, key) { const L = LINES[key], N = L.nm, col = typeof AF_BOSS !== 'undefined' && AF_BOSS.of(L.id) ? AF_BOSS.of(L.id).col : { bar: '#8FE8C6', body: '#4F7FA0' }; if (!SPEC[key]) SPEC[key] = E.specOf({ el: 'dark', seed: 2111 + KEYS.indexOf(key) * 97, name: N.name, short: N.short, sub: L.sub, hp: 1, dmg: 1, r: 1.2, spd: 2, palette: { tint: '#10203A', tintK: 0.8, pal: {}, col: col.bar, glow: col.body, core: N.core } }); return SPEC[key]; }
  /* the ground in front of the gate is kept open (339): hills, rocks, wedges, trees and arches stay all round it. What must stay (a great ice crystal, a machine, a box to break) is not in this list */
  const STANDS = /^(snowhill|snowrock|icewedge|frozenvane|icetree|obsarch|telescope|stonearch)$/;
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
  if (typeof HD !== 'undefined' && HD && HD.use) { const P = G.part(KEY), l0 = P.leave; P.early = true; P.leave = ctx => { l0(ctx); for (const k of KEYS) { const q = AF_BOSS.of(LINES[k].id); if (q && q.leave) q.leave(); } AUR_G.far(); }; HD.use('aurora', 'guards', P); }   // (pictures painted by hand go with the stage too)
  /* every stage of the rift (after the layers of 20s6d, 20s6e, 20s6f and the rest, which stay as they are): a dungeon's gate gets its guard */
  const Rf = typeof RIFT_BY_ID !== 'undefined' && RIFT_BY_ID.aurora;
  if (Rf && !Rf.__guards) { Rf.__guards = 1; const e0 = Rf.everyStage; Rf.everyStage = function (X, self, H) { let a = {}; try { a = (e0 && e0.apply(this, arguments)) || {}; } catch (e) { a = {}; try { console.error('aurora everyStage', e); } catch (q) {} } const S = self.S || {}; if (S.kind !== 'fight' || !X.F.rift || X.F.rift.gate) return a;
    let L = null; try { L = place(X, self, H); } catch (e) { try { console.error('AUR_GUARDS', e); } catch (q) {} } if (!L) return a;
    return Object.assign({}, a, { guard: L, update(dt) { if (a.update) a.update(dt); L.update(dt); }, drawGround(c) { if (a.drawGround) a.drawGround(c); L.drawGround(c); }, drawOver(c) { if (a.drawOver) a.drawOver(c); L.drawOver(c); } }); }; }
  /* 20s6f asks before it arms the old lesser boss as a giant Cocopet: is the gate the new beast's? */
  const takes = mini => { const E = EM(); return !!(OLD[mini] && E && E.arm && E.layer && G.dress(OLD[mini])); };
  return { LINES, KEY, KEYS, OLD, place, takes, ranges: stage => G.ranges(stage, KEY) };
})();
if (typeof window !== 'undefined') window.AUR_GUARDS = AUR_GUARDS;
