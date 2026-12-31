/* ---------- v723 HERO · the Dancer, as a job (docs/JOBS.md): her name, looks, moves and words, her body and pictures handed to 31yj1 ----------
   The numbers stand in DANCER_RULES (31yk6), out of the user's Dancer_Abilities.json; only what the game rules itself is the game's: MP (14 or 18, an ultimate 65) in place of a gauge, an ultimate's 20 seconds. ---------- */
(() => {
  if (typeof HERO_JOBS === 'undefined' || !HERO_JOBS || typeof DANCER_BODY === 'undefined' || !DANCER_BODY || typeof DANCER_MOVES === 'undefined' || !DANCER_MOVES) return;
  if (typeof GLYPHS !== 'undefined') Object.assign(GLYPHS, {
    d_reel: [['s', 'M4 8c5-4 11-4 16 0M3 13c6 4 12 4 18 0M5 18c5 3 9 3 14 0'], ['f', gCirc(12, 12.5, 2.6)]],
    d_ribbon: [['f', 'M3 4c5 1 8 5 9 8 1-3 4-7 9-8-1 6-4 8-7 8.6 3 .8 6 3.4 7 8.4-5-1-8-5-9-8-1 3-4 7-9 8 1-5 4-7.600 7-8.400C7 12 4 10 3 4z']],
    d_shield: [['f', 'M12 2.8l7.5 3.200v5.200c0 5.200-3.700 8.800-7.500 10.200-3.800-1.400-7.500-5-7.500-10.200V6z'], ['d', 'M12 7c2 2 2 5 0 8-2-3-2-6 0-8zM8 10c1 3 2 4.500 4 5M16 10c-1 3-2 4.500-4 5']],
    d_paw: [['f', 'M12 11.500c3.500 0 6.500 3.500 6.500 6.300 0 3.400-4 2.200-6.500 2.200s-6.500 1.200-6.500-2.200c0-2.800 3-6.300 6.500-6.300z'], ['f', gCirc(5, 10.500, 2.200)], ['f', gCirc(9.200, 5.800, 2.300)], ['f', gCirc(14.800, 5.800, 2.300)], ['f', gCirc(19, 10.500, 2.200)]],
    d_koi: [['f', 'M3 12c4-6 10-7 14-3l4.500-3.500c-.5 3-.5 4 0 9L17 13.500c-4 5-10 4.500-14-1.500z'], ['d', 'M7 11.200v.2M11 8.500c1.500 2 1.500 4.500 0 7']],
    d_wheel: [['s', 'M3.500 12a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0M12 3.500v17M3.500 12h17M6 6l12 12M18 6L6 18'], ['f', gCirc(12, 12, 2.800)]],
    d_lantern: [['f', 'M9 4h6v2c3 1.500 4.500 3.500 4.500 6S18 16.500 15 18v1.500H9V18c-3-1.500-4.500-3.500-4.500-6S6 7.500 9 6z'], ['d', 'M12 6v12M8.500 7.500c-1.500 3-1.500 6 0 9M15.500 7.500c1.500 3 1.500 6 0 9'], ['s', 'M12 1.800V4M12 19.500v3']],
    d_curtain: [['f', 'M2.500 3h8.500c0 7-3 9-4.500 18h-4zM21.500 3H13c0 7 3 9 4.500 18h4z'], ['d', 'M6 4c0 6-1 9-2 16M18 4c0 6 1 9 2 16']],
    d_pavilion: [['f', 'M12 2.500C10 7 6 9 1.800 9.500L4 12h16l2.200-2.500C18 9 14 7 12 2.500z'], ['s', 'M5.500 12v9M18.500 12v9M3 21h18']],
    d_fan: [['f', 'M12 21L3 9.500C5 6.500 8.500 4.800 12 4.800s7 1.700 9 4.700z'], ['d', 'M12 21V5M12 21L7 6.500M12 21l5-14.500']],
    d_mask: [['f', 'M2.500 7c3-1.500 6-1 9.500 1 3.500-2 6.500-2.500 9.500-1 .5 6-2 10-5.500 10-2 0-3-2-4-2s-2 2-4 2c-3.500 0-6-4-5.500-10z'], ['d', gCirc(7.800, 11, 1.700)], ['d', gCirc(16.200, 11, 1.700)]],
    d_sun: [['f', gStar(12, 12, 10.500, 12, 7.600)], ['d', gCirc(12, 12, 4)]],
    d_phoenix: [['f', 'M12 3c1.500 1 2 2.500 1.500 4.500C17 7 20 5 22 2.500c.5 6-2.500 10-7 11 .5 3 2 5.500 4 8-3-.5-5.500-2-7-4.500-1.500 2.500-4 4-7 4.500 2-2.500 3.500-5 4-8-4.500-1-7.500-5-7-11C4 5 7 7 10.500 7.500 10 5.500 10.500 4 12 3z']],
    d_bow: [['s', 'M4.500 6.500c4-2.500 11-2.500 15 0M6 11.500c3.500-2 8.500-2 12 0M7.500 16c2.500-1.500 6.500-1.500 9 0'], ['f', gStar(12, 20, 3.200)]],
  });
  const G = { S01: 'd_reel', S02: 'dash', S03: 'flame', S04: 'd_ribbon', S05: 'orbit', S06: 'd_paw', S07: 'burst', S08: 'd_shield', S09: 'feather', S10: 'd_bow', U01: 'd_koi', U02: 'd_wheel', U03: 'd_lantern', U04: 'd_curtain', U05: 'd_pavilion', U06: 'd_fan', U07: 'd_mask', U08: 'd_sun', U09: 'd_phoenix', U10: 'd_lantern' }, moves = {};
  for (const c in DANCER_RULES) { const R = DANCER_RULES[c], u = c[0] === 'U'; moves[R.key] = [u ? 'ult' : 'strong', R.rank, R.name, G[c], u ? 65 : R.mp, u ? 20 : R.cd, R.desc, 'fire']; }
  const B = DANCER_BODY, dir = () => HERO_JOBS.dir(), V = () => '?v=' + B.VER, key = (look, boy) => 'd' + (boy ? 'b' : 'g') + look[1], own = k => k.slice(1);
  /* her body, as 31yj1 asks for one. Behind the loading screen: the file, the mesh, her programs, the pen, and the things of her powers, one a step */
  let things = null; const body = { key, has: k => B.has(own(k)), load: k => B.load(own(k)), made: () => B.made() && things === true, wear: k => { B.wear(own(k)); return body.worn; }, get worn() { return B.worn ? 'd' + B.worn : null; }, LIGHT: B.LIGHT, own: ['dancer'], ranges: ['dancerfx'],
    make(all) { if (!B.make(all)) return false; if (things === true) return true; if (!things) things = DANCER_THINGS ? DANCER_THINGS.jobs() : []; if (typeof DANCER_PEN !== 'undefined' && DANCER_PEN) DANCER_PEN.want(); do { const f = things.shift(); if (f) f(); } while (all && things.length); if (!things.length) { things = true; return true; } return false; },
    drop() { B.drop(); things = null; if (DANCER_THINGS) DANCER_THINGS.free(); try { AF_ART.release('dancerpen'); } catch (e) {} } };
  /* (in the town and in the menus her rings turn round her; in a fight a move may carry them off: then they are drawn with its picture) */
  const make = () => { const her = DANCER_MOVES.make(); her.items = o => B.items(her.A, { rings: !her.A.sep, tint: o && o.tint }); return her; };
  HERO_JOBS.add('dancer', { name: 'Dancer', role: 'Fire and tempo', el: 'fire', els: ['fire'], col: { main: '#FF8A3C', pale: '#FFE9B8', deep: '#A3201E', ink: '#2A0A0C', ui: ['#E8B84A', '#C5303A', '#1E9C93'] }, weapon: { fam: 'an', word: 'Anklets', line: 'Four floating anklets' }, unlock: { rift: 3 },
    looks: { a1: { name: 'Festival Dancer', r: 1 }, a3: { name: 'Flame Weaver', r: 3 }, a5: { name: 'Phoenix Waltz', r: 5 } }, bonus: null, passive: { id: 'spiral', name: 'Phoenix Spiral', short: 'Diving swirl damage x1.25', desc: 'The whole diving swirl deals 1.25 times its damage, from the first dive through both slides to Skybreaker.', mods: { dive: 1.25 } },
    normal: { key: 'hd_rings', name: 'Four Anklets', glyph: 'orbit', desc: 'Eight taps, eight hits. Four flaming anklets strike in turn. The eighth is the finisher: within 1 second of it Heel Spark and Final Bow hit harder.', presses: 8, iv: 0.30 }, note: '8 taps, 8 hits', moves, start: ['hd_silk', 'hd_quick', 'hd_tides'], change: { shed: ['ember', 'petal'], bell: 587 },
    body, make, fight: ctx => DANCER_FIGHT(ctx), pics: (look, boy) => { const k = (boy ? 'b' : 'g') + look[1]; return { face: dir() + 'dancer-face-' + k + '.webp' + V(), full: dir() + 'dancer-' + k + '.webp' + V() }; } });
})();
