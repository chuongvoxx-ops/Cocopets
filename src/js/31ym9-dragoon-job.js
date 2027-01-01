/* ---------- v735 HERO · the Dragoon, as a job (docs/JOBS.md, docs/DRAGOON.md part A): her name, looks, moves and words, her body and pictures handed to 31yj1 ----------
   The numbers stand in DRAGOON_RULES (31ym4), out of the user's Dragoon_Abilities.json; the words here, short and plain, tell them as they are now (twice the blows, twice the reach: his word). Without 31ym4 the page runs all the same: she stands, runs and is shown, and has no moves of her own. ---------- */
(() => {
  if (typeof HERO_JOBS === 'undefined' || !HERO_JOBS || typeof DRAGOON_BODY === 'undefined' || !DRAGOON_BODY || typeof DRAGOON_MOVES === 'undefined' || !DRAGOON_MOVES) return;
  if (typeof GLYPHS !== 'undefined') Object.assign(GLYPHS, {
    g_lance: [['f', 'M21.500 2.500l-1.600 6.600-3.800.400-1.600-1.600.400-3.800z'], ['s', 'M15.400 8.600L4.800 19.200M12.800 7.200l4 4'], ['f', 'M5.600 16.800l1.600 1.600-4.700 3.100z']],
    g_pin: [['f', 'M1.500 13.400l12-1.500v-2.400L22.500 13.400l-9 3.900v-2.400z'], ['f', gStar(7, 6.300, 4.600, 4, 1.500)], ['s', 'M4 19.500h9M7 22h4']],
    g_fang: [['s', 'M3 17.500C4.200 7.500 10.500 3 16.200 4.200'], ['f', 'M16.800 2.600l4.600 3.800-1.300 9.200-3.300 5.600-2.600-6.200.500-8.400z'], ['d', 'M17.500 6.500l-.4 11.500'], ['s', 'M8.500 21.500h4M21 21.500h1.500']],
    g_hook: [['s', 'M2.500 20.500L13 10'], ['f', 'M12 11.800c-1.600-4.600 1.200-9.300 6.400-9.300 2.300 0 3.700 1 4.100 2.600-2.100-.900-4.300-.500-5.300 1.200-.9 1.600-.3 3.300 1.300 4.200l-3.200 3.500z'], ['f', 'M5 13.500l-3.300.3 2.400 2.300zM10.500 19l-.3 3.300-2.300-2.400z']],
    g_hail: [['f', 'M5.500 2l2 7-2 3.500-2-3.500zM12.500 4.500l2 7-2 3.500-2-3.500zM19 2l2 7-2 3.500-2-3.500z'], ['f', 'M3 21.500l2.500-4.500 2.300 2.300 3.200-4.300 3 4.300 2.700-3.300 4.300 5.500z']],
    g_wake: [['s', 'M1.500 21.500h21'], ['f', 'M3 20l1.700-4.500L6.500 20zM7.500 20l2.200-7.500L12 20zM13 20l2.400-11L18 20zM18.500 20l1.900-7 2 7z'], ['s', 'M3 10.500C7 5.500 12.500 3 20.500 3.500']],
    g_front: [['f', 'M2 12l19-9.500-3 6.200 4.500.300-5 2.800L22.500 15l-4.500.300 3 6.200z'], ['d', 'M5.500 12h11.500M8.500 11l7.500-3.300M8.500 13l7.500 3.300']],
    g_tail: [['f', 'M8 12l14.500-4.500-5 4.500 5 4.500z'], ['s', 'M1.500 7.500c4-1.500 7-1 9.500.600M1.500 12h5M1.500 16.500c4 1.500 7 1 9.500-.600'], ['d', 'M11.500 12h6']],
    g_stance: [['f', 'M9 2.500l7 3v6c0 5-3.200 8.300-7 10-3.800-1.700-7-5-7-10v-6z'], ['d', 'M9 6.500l2.300 5-2.300 7-2.300-7z'], ['s', 'M17.500 20.500l5-5M18.500 15l4.500-2.500']],
    g_needle: [['f', 'M1.500 10.800L13 9.500l9.500 2.500-9.500 2.500-11.500-1.300z'], ['s', 'M5 6.500c2.300 3.400 2.300 7.600 0 11M9 5.200c2.800 4.200 2.800 9.400 0 13.600M13 6.500c2.300 3.400 2.300 7.600 0 11']],
    g_dive: [['f', 'M12 20.500l-2.600-6.300 1.200-10.700h2.800l1.200 10.700z'], ['s', 'M7.500 6.500L4.300 3.800M7 10L2.500 8.500M16.500 6.500l3.200-2.700M17 10l4.500-1.500'], ['s', 'M2.500 17.500c1 2.700 4.600 4.300 9.500 4.300s8.500-1.600 9.500-4.300']],
    g_starfall: [['f', gStar(12, 6.500, 5.800, 4, 1.700)], ['f', 'M12 22.500l-2-5 1-7h2l1 7z'], ['s', 'M4 15l3.200 1.500M20 15l-3.200 1.500M3 21l4.500-1.500M21 21l-4.500-1.500']],
    g_ridge: [['f', 'M1.500 21.500L5 12l3 3.500L12.500 5l3 6.500L19 2.500l3.500 19z'], ['d', 'M12.500 9l-2 9.500M18.700 7.500l-1.700 11M5.200 15l-.9 4']],
    g_rail: [['f', 'M1.500 9.300L15 7.500V4.500L22.500 10 15 15.500v-3L1.500 12.200z'], ['s', 'M2 17h20M2 21.500h20M5.500 17l-1.500 4.500M11.500 17l-1 4.500M17.500 17l.5 4.500']],
    g_north: [['s', 'M12 12m-8.500 0a8.500 8.500 0 1 0 17 0a8.500 8.500 0 1 0-17 0'], ['f', gStar(12, 12, 11.500, 4, 2.500)], ['d', gCirc(12, 12, 1.600)]],
    g_wyvern: [['f', 'M12 9.500c1.200-1.600 2.800-2 4.500-1.300L23 3c-.3 5-1.300 8.500-3.800 11l-.6-2.500-2.200 4-1.100-2.300L12 22l-3.300-8.800-1.100 2.300-2.200-4-.6 2.500C2.300 11.500 1.300 8 1 3l6.500 5.200c1.700-.7 3.300-.3 4.500 1.300z'], ['f', 'M10.300 7.500L12 2l1.700 5.500-1.700 1.300z']],
    g_mirror: [['f', 'M12 10.500L9.700 5.500 11 1.500h2l1.300 4z'], ['s', 'M1.500 12h21'], ['s', 'M12 13.500l-2.300 5L11 22.500h2l1.300-4z'], ['s', 'M5 9.300L3 7.500M19 9.300l2-1.800M5 14.700l-2 1.800M19 14.700l2 1.800']],
    g_stars: [['f', gStar(4, 7.500, 3, 4, 1)], ['f', gStar(9, 3.500, 3, 4, 1)], ['f', gStar(15.500, 4, 3, 4, 1)], ['f', gStar(20.500, 8.500, 3, 4, 1)], ['s', 'M4 7.500l5-4 6.500.500 5 4.500'], ['f', 'M12 22.500l-2-5.500 1.300-7h1.400l1.300 7z'], ['s', 'M6 12l1.500 5M18 12.500L16.500 17']],
    g_horizon: [['s', 'M1.500 14.500h21'], ['f', 'M3 21.500l2.500-5H10l-1 5zM10.500 21.500l1-5h4l1.500 5zM18.500 21.500l-1.300-5h3l2.300 5z'], ['f', 'M2 11.500C6 5 14 2 22 5.500c-6.500-.5-11.500 2-14.500 6z']],
    g_wings: [['f', 'M11 21L9.500 9C7.500 5 4.500 3 1 2.500 1 9 3 13 7 15.500L3.500 16c1.800 2.800 4 4.500 7.500 5zM13 21l1.500-12C16.500 5 19.500 3 23 2.500c0 6.500-2 10.500-6 13l3.500.5c-1.800 2.800-4 4.500-7.500 5z']],
    g_avalanche: [['f', 'M1.500 21.500V9c4.500-5 10-6.500 14.500-4 3 1.700 3.500 5 1.300 6.500-1.800 1.200-3.800.2-3.800-1.500-2.300.6-3 3.500-1.500 6 1.700 2.800 5.500 4.500 10.500 5.500z'], ['f', gCirc(20.500, 14, 1.500)], ['f', gCirc(18, 17.800, 1)], ['f', gCirc(21.500, 6.500, 1)]],
  });
  /* [slot, rank, name, glyph, MP, cooldown, words]. Names, ranks, MP and cooldowns are the rules' where 31ym4 is there */
  const WORDS = {
    S01: ['hg_skypin', 1, 'Skypin', 'g_pin', 14, 6, 'Pierce a long line with an ice-tipped lance, two hits. The first enemy is marked for 6 seconds. Vaulting Fang or Starfall Descent spends the mark for extra damage.'],
    S02: ['hg_fang', 1, 'Vaulting Fang', 'g_fang', 14, 9, 'Vault to the marked enemy, or to where you aim, and drive the lance into the ground. Two hits in a wide circle. Your landing is fixed just before you come down.'],
    S03: ['hg_hook', 2, 'Rime Hook', 'g_hook', 14, 7, 'Catch the first enemy on a hook of ice and drag it to you. The returning shaft cuts everyone in between twice.'],
    S04: ['hg_hail', 2, 'Hailstep', 'g_hail', 14, 8, 'Kick off your planted lance and leap back. The burst hits twice and freezes lighter enemies for 1 second. Then hail strikes the same ground twice more.'],
    S05: ['hg_wake', 3, 'Shardwake', 'g_wake', 18, 8, 'Skate through the enemy with a sweep that cuts twice. 0.8 seconds later crystals burst along your trail, twice, and stagger them for a moment.'],
    S06: ['hg_front', 3, 'Cold Front', 'g_front', 18, 10, 'Stamp a wide fan of ice out of the ground, two hits. It slows enemies by 45% for 4 seconds. Your first landing inside it strikes all around you twice more.'],
    S07: ['hg_tail', 4, 'Tailwind Thrust', 'g_tail', 18, 7, 'Glide in and thrust through the first enemy, two hits. Within 2 seconds of landing a jump or a dive, a jet of ice bursts from the point and hits twice more.'],
    S08: ['hg_stance', 4, 'Icicle Stance', 'g_stance', 18, 11, 'Brace your lance for 1 second and take 55% less damage from the front. Then thrust, two hits. If you blocked a hit, the whole line freezes for 1.5 seconds.'],
    S09: ['hg_needle', 5, 'Permafrost Needle', 'g_needle', 18, 8, 'Drill a line through the pack, two hits. Enemies already slowed or frozen take extra damage. Everyone hit is slowed by 30% for 3 seconds.'],
    S10: ['hg_dive', 5, 'High Dive', 'g_dive', 18, 10, 'Leap to a circle, strike it twice as you land, and bound back to where you stood. A patch of frost stays for 4 seconds and slows by 40%.'],
    U01: ['hg_starfall', 1, 'Starfall Descent', 'g_starfall', 65, 20, 'Rise above a star and plunge through its heart. The point strikes the centre twice, then a wide wave of frost rolls out twice. Spends the mark of Skypin for extra damage.'],
    U02: ['hg_whitewake', 1, 'Whitewake', 'g_ridge', 65, 20, 'Sweep a ridge of ice up under the pack and spring back. Then a breaking wave rolls along it. Two hits each. Slows enemies by 40% for 3 seconds.'],
    U03: ['hg_express', 2, 'Glacier Express', 'g_rail', 65, 20, 'Ride your lance down a run of ice. The point pierces, the shaft sweeps the far end, and the whole track bursts. Two hits each.'],
    U04: ['hg_north', 2, 'Spear of True North', 'g_north', 65, 20, 'A polar star lines up with your lance. Hurl a giant lance of light down a long column, two hits. Enemies in the far half take extra damage.'],
    U05: ['hg_cradle', 3, 'Wyvern’s Cradle', 'g_wyvern', 65, 20, 'Three beats of great wings draw enemies into the eye of a storm, two hits each. Then a wyvern of ice dives through it and strikes twice.'],
    U06: ['hg_mirror', 3, 'Mirror Lake', 'g_mirror', 65, 20, 'Dive onto your own reflection in the ice, two hits. One second later your mirrored self breaks up through the same circle and strikes twice more.'],
    U07: ['hg_stars', 4, 'Falling Constellation', 'g_stars', 65, 20, 'Five star lances chase the enemy and each bursts twice. The last pins a spot where a great star explodes half a second later, two hits.'],
    U08: ['hg_horizon', 4, 'Frostbite Horizon', 'g_horizon', 65, 20, 'A silver line sweeps the ground ahead and freezes lighter enemies for 2 seconds. Flip over it and shatter the frozen field. Two hits each.'],
    U09: ['hg_wyvern', 5, 'Winter Wyvern', 'g_wings', 65, 20, 'Spread wings of crystal. Two passes rake a cross into the ground, then you dive into its centre. Two hits each. Aim the centre to land them all.'],
    U10: ['hg_avalanche', 5, 'The Last Avalanche', 'g_avalanche', 65, 20, 'Drive your lance through a glacier. Four shelves of ice roll down the lane and push the pack ahead. The last one buries the whole path. Two hits each.'],
  };
  const RULES = typeof DRAGOON_RULES !== 'undefined' && DRAGOON_RULES ? DRAGOON_RULES : null, moves = {}; for (const c in WORDS) { const [key, rank, name, glyph, mp, cd, words] = WORDS[c], R = RULES && RULES[c] || {}, u = c[0] === 'U'; moves[R.key || key] = [u ? 'ult' : 'strong', R.rank || rank, R.name || name, glyph, u ? 65 : R.mp || mp, u ? 20 : R.cd || cd, words, 'frost']; }
  const B = DRAGOON_BODY, dir = () => HERO_JOBS.dir(), V = () => '?v=' + B.VER, key = (look, boy) => 'g' + (boy ? 'b' : 'g') + look[1], own = k => k.slice(1);
  /* her body, as 31yj1 asks for one. Behind the loading screen: the file, the mesh, her programs, and the ice of her powers, a step a call */
  let things = null; const ICE = () => (typeof DRAGOON_ICE !== 'undefined' && DRAGOON_ICE ? DRAGOON_ICE : null);
  const body = { key, has: k => B.has(own(k)), load: k => B.load(own(k)), made: () => B.made() && things === true, wear: k => { B.wear(own(k)); return body.worn; }, get worn() { return B.worn ? 'g' + B.worn : null; }, LIGHT: B.LIGHT, own: ['dragoon'], ranges: ['dragoon'],
    make(all) { if (!B.make(all)) return false; if (things === true) return true; const I = ICE(); if (!I) return (things = true); if (!things) { things = { n: 0 }; I.want(); } if (I.step(!!all) || ++things.n > 4000) things = true; return things === true; },
    drop() { B.drop(); things = null; const I = ICE(); if (I) I.letGo(); } };
  HERO_JOBS.add('dragoon', { name: 'Dragoon', role: 'Ice lancer', el: 'frost', els: ['ice'], power: 1.5, col: { main: '#5CB8FF', pale: '#E4F6FF', deep: '#1A3AA0', ink: '#050B22', ui: ['#D4E6F6', '#2C62DA', '#35C8C4'] }, weapon: { fam: 'sp', word: 'Lance', line: 'Lance or spear' }, unlock: { rift: 6 },
    looks: { a1: { name: 'Frost Lancer', r: 1 }, a3: { name: 'Glacier Fang', r: 3 }, a5: { name: 'Winter Wyvern', r: 5 } }, bonus: null,
    passive: { id: 'skybound', name: 'High Jump', short: 'High Jump after a jump attack', desc: 'After a jump attack, press Jump again for a High Jump: up into the sky, then down on your foes with the force of a strong attack. 25 MP. Works for you and your pets. At rank V it becomes Super High Jump: a second, higher one follows free of charge for 1.5 times the damage. Jump attacks deal 1.25 times damage.', mods: { jump: 1.25, high: 1 } },
    normal: { key: 'hg_lance', name: 'Frost Lance', glyph: 'g_lance', desc: 'Six taps: two thrusts, a wide sweep, two more thrusts and a great lunge. Every tap hits twice, with the lance and with the ice that breaks behind it. The lunge is the finisher.', presses: 6, iv: 0.34 }, note: '6 taps, 12 hits', moves, start: ['hg_skypin', 'hg_fang', 'hg_starfall'], change: { shed: ['frost', 'spark'], bell: 784 },
    /* her ultimates are scenes (31ym6b) */ scenes: /^(l\d|U\d\d)$/,
    body, make: () => DRAGOON_MOVES.make(), fight: ctx => (typeof DRAGOON_FIGHT !== 'undefined' && DRAGOON_FIGHT ? DRAGOON_FIGHT(ctx) : { normal: () => 0, strong() {}, ult() {}, can: () => '', update() {}, under() {}, over() {}, kinds: {} }), pics: (look, boy) => { const k = (boy ? 'b' : 'g') + look[1]; return { face: dir() + 'dragoon-face-' + k + '.webp' + V(), full: dir() + 'dragoon-' + k + '.webp' + V() }; } });
})();
