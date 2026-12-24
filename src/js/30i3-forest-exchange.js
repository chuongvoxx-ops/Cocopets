/* ---------- AF economy 3/3: the live recipes, the field exchange, the coverage proof, the module (docs/FOREST.md, Corrections W6) ----------
   RECIPES   AF_ECON.recipes(G): every upgrade recipe of the live game, read from the game's own tables (G: AF_ECON.live() in the
             page, tools/forest-recipes.js in node: the same tables pulled out of the source). Nothing is retyped here: a rank's
             needs are wepNeedNext's own answer, an evolution's gem is STAGES', a fusion's stones fuseStonesFor's.
             A need is [id, n, 'use' | 'req']: 'wmat:iron', 'gem:quartz', 'cur:coins', 'cur:crystals', 'cur:fusionStones',
             'req:bond', 'req:xp', 'dup:card', forest items, and pools ('any:part:armour').
   EXCHANGE  AF_ECON.EX: the field exchange's ratios, the brief's own: 3 gems of a grade for 1 chosen gem of that grade (a forest
             gem, or the game's evolution gem of that grade), 4 common parts for 1 chosen part, 8 fibres for 1 chosen refined
             part, 3 catalysts for 1 chosen rare smith's material, 5 catalysts for 1 Fusion Stone. All one way: nothing the
             exchange gives can be handed back for what it cost. No pet, no equipment, no crystals, nothing sold for coins.
             AF_ECON.exchange(id, choice, { times, pay, keep, tx }) is the one step (pay and receive together, exactly once; `keep`:
             items of a pool that must not be paid with; `tx`: an id made when the trade was shown, so a second press of the same
             button is refused). AF_ECON.quote(…) says beforehand exactly what that step would do, or why it cannot be done.
             The camp's screen for it is 30i5 (v635 P2-exchange). The study page (`page`) and Refit in the smith's UI are not in play.
             (v635 P2-exchange) `ref`, 3 refined parts for 1 chosen: refined armour and headgear parts had no use without Refit, and
             they are given in play: everything collected must be good for something.
   REFIT     AF_ECON.REFIT (30i): armour and headgear have no upgrade in the live game. With the switch on, the recipe list
             carries the proposed Refit (five steps of a piece's own roll inside its rarity's band, never its rarity; forest
             parts and coins, no crystals); with it off those slots are reported as having no recipe.
   COVERAGE  AF_ECON.coverage(recipes): start from what the forest gives again and again (AF_ECON.SOURCES), expand through the
             exchange until nothing new is reached, and judge every need: a consumable no path reaches is `missing`, one that
             only exchanges among themselves could make is `circular`, one whose path is closed to a level band is `band`.
             Crystals are the game's own paid currency: listed, never granted, not a gap (the decision in force).
             AF_ECON.effort(): minutes of play an item, from the yields, the timers and the survey's distances (the model's
             assumptions are AF_ECON.MODEL, printed in the report).
   MODULE    AF.mod('economy'): the harvest part (30i2) with the interface of FOREST.md 5.3. ---------- */
(() => {
  const E = AF_ECON, D = AF.D, Y = E.Y;

  /* ---- pools: "any of these" ---- */
  const POOLS = {
    'any:gem1': E.ofKind('gem', 1), 'any:gem2': E.ofKind('gem', 2), 'any:part': E.ofKind('part'), 'any:trophy': E.ofKind('trophy'),
    'any:part:weapon': E.ofKind('part').filter(id => E.ITEMS[id].slot === 'weapon'), 'any:part:armour': E.ofKind('part').filter(id => E.ITEMS[id].slot === 'armour'), 'any:part:headgear': E.ofKind('part').filter(id => E.ITEMS[id].slot === 'headgear'),
    'any:herb': E.ofKind('polish').concat(E.ofKind('resin')),
    'any:ref': E.ofKind('ref'), 'any:ref:weapon': E.ofKind('ref').filter(id => E.ITEMS[id].slot === 'weapon'), 'any:ref:armour': E.ofKind('ref').filter(id => E.ITEMS[id].slot === 'armour'), 'any:ref:headgear': E.ofKind('ref').filter(id => E.ITEMS[id].slot === 'headgear'),
  };
  const POOL_NAME = { 'any:gem1': 'any forest gems', 'any:gem2': 'any flawless forest gems', 'any:part': 'any common parts', 'any:trophy': 'any trophy', 'any:part:weapon': 'weapon parts (Antler chip, Coil tendon, Ember pin)', 'any:part:armour': 'armour parts (Basalt plate, Corkhide)', 'any:part:headgear': 'headgear parts (Sail plume, Petal veil)', 'any:herb': 'Leaf polish or Cap resin', 'any:ref': 'any refined parts', 'any:ref:weapon': 'refined weapon parts', 'any:ref:armour': 'refined armour parts', 'any:ref:headgear': 'refined headgear parts' };
  E.POOLS = POOLS;
  const label = id => POOL_NAME[id] || E.name(id);

  /* ---- the field exchange (data). in: what is paid; out: what may be chosen (n of one of them) ---- */
  const EX = [
    { id: 'gem1', name: '3 gems for 1 chosen gem (ordinary grade)', in: [['any:gem1', 3]], out: E.ofKind('gem', 1).concat(['gem:quartz', 'gem:amethyst', 'gem:citrine']), n: 1 },
    { id: 'gem2', name: '3 flawless gems for 1 chosen gem (high grade)', in: [['any:gem2', 3]], out: E.ofKind('gem', 2).concat(['gem:emerald', 'gem:sapphire']), n: 1 },
    { id: 'part', name: '4 common parts for 1 chosen part', in: [['any:part', 4]], out: E.ofKind('part'), n: 1 },
    { id: 'fibre', name: '8 binding fibres for 1 chosen refined part', in: [['af_fibre', 8]], out: E.ofKind('ref'), n: 1 },
    { id: 'herb', name: '6 of Leaf polish and Cap resin for 1 chosen refined part', in: [['any:herb', 6]], out: E.ofKind('ref'), n: 1 },
    { id: 'ref', name: '3 refined parts for 1 chosen refined part', in: [['any:ref', 3]], out: E.ofKind('ref'), n: 1 },
    { id: 'cat', name: '3 catalysts for 1 chosen rare smith\u2019s material', in: [['af_cat', 3]], out: ['wmat:sky', 'wmat:ember'], n: 1 },
    { id: 'cat2', name: '3 high-grade catalysts for 1 Dragonstar Heart', in: [['af_cat2', 3]], out: ['wmat:star'], n: 1 },
    { id: 'catdown', name: '1 high-grade catalyst for 2 catalysts', in: [['af_cat2', 1]], out: ['af_cat'], n: 2 },
    { id: 'fuse', name: '5 catalysts for 1 Fusion Stone', in: [['af_cat', 5]], out: ['cur:fusionStones'], n: 1 },
    { id: 'stone1', name: '1 upgrade stone for 1 Iron Stone', in: [['af_stone', 1]], out: ['wmat:iron'], n: 1 },
    { id: 'stone2', name: '2 upgrade stones for 1 Moonsilver Stone', in: [['af_stone', 2]], out: ['wmat:moon'], n: 1 },
    { id: 'wpart1', name: '3 Antler chips for 1 Iron Stone', in: [['af_part_brinebuck', 3]], out: ['wmat:iron'], n: 1 },
    { id: 'wpart2', name: '3 Coil tendons for 1 Moonsilver Stone', in: [['af_part_reedvolt', 3]], out: ['wmat:moon'], n: 1 },
    { id: 'wpart3', name: '3 Ember pins for 1 Skyglass Shard', in: [['af_part_cinderquill', 3]], out: ['wmat:sky'], n: 1 },
    { id: 'wref', name: '2 refined weapon parts for 1 Phoenix Ember', in: [['any:ref:weapon', 2]], out: ['wmat:ember'], n: 1 },
    { id: 'trophy', name: 'a trophy refined into 1 chosen top-grade input', in: [['any:trophy', 1]], out: ['gem:starstone', 'wmat:star', 'af_cat2'], outN: { 'af_cat2': 2 }, n: 1 },
    { id: 'page', name: '3 catalysts for 1 ability study page', in: [['af_cat', 3]], out: ['af_page'], n: 1, pass: 2 },
  ];
  E.EX = EX;
  const exOf = id => EX.find(x => x.id === id) || null;
  /* pay a pool from the bag: what was named, else the fullest stacks first (never the item being asked for, nor one the player keeps) */
  const poolOf = (p, choice, keep) => POOLS[p].filter(q => q !== choice && !(keep && keep.indexOf(q) >= 0));
  function payPlan(x, choice, pay, keep) {
    const out = [];
    for (const [id, n] of x.in) { if (!POOLS[id]) { out.push([id, n]); continue; }
      let left = n; const took = new Map();
      if (Array.isArray(pay)) for (const p of pay) if (POOLS[id].indexOf(p[0]) >= 0 && left > 0) { const k = Math.min(left, p[1] | 0, E.have(p[0]) - (took.get(p[0]) || 0)); if (k > 0) { took.set(p[0], (took.get(p[0]) || 0) + k); left -= k; } }
      const rest = poolOf(id, choice, keep).sort((a, b) => E.have(b) - E.have(a) || POOLS[id].indexOf(a) - POOLS[id].indexOf(b));
      for (const q of rest) { if (left <= 0) break; const k = Math.min(left, E.have(q) - (took.get(q) || 0)); if (k > 0) { took.set(q, (took.get(q) || 0) + k); left -= k; } }
      if (left > 0) return null; took.forEach((k, q) => out.push([q, k])); }
    return out;
  }
  const outOf = (x, choice) => (x.outN && x.outN[choice]) || x.n, timesOf = o => Math.max(1, Math.min(99, o.times | 0 || 1));
  /* what a trade would do, without doing it: { ok, why: '' | none | choice | short | full, times, need: [{ id, n, have }], paid, got, max,
     hold, cap }. have: what may be paid with (a pool without the chosen item and the kept ones); max: how often it can be done now */
  E.quote = (id, choice, o) => {
    o = o || {}; const x = exOf(id); if (!x) return { ok: false, why: 'none' };
    choice = choice || (x.out.length === 1 ? x.out[0] : null); if (x.out.indexOf(choice) < 0) return { ok: false, why: 'choice' };
    const times = timesOf(o), per = outOf(x, choice), cap = E.capOf(choice), hold = E.have(choice);
    const need = x.in.map(([q, k]) => ({ id: q, n: k * times, per: k, have: POOLS[q] ? poolOf(q, choice, o.keep).reduce((s, i) => s + E.have(i), 0) : E.have(q) }));
    const byPay = Math.min.apply(null, need.map(q => Math.floor(q.have / q.per))), byRoom = Math.floor((cap - hold) / per), max = Math.max(0, Math.min(99, byPay, byRoom));
    const why = need.some(q => q.have < q.n) ? 'short' : byRoom < times ? 'full' : '';
    return { ok: !why, why, times, choice, need, paid: why === 'short' ? null : payPlan({ in: x.in.map(q => [q[0], q[1] * times]) }, choice, null, o.keep), got: [[choice, per * times]], max, byPay, byRoom, hold, cap };
  };
  /* one exchange, `times` over: paid and received in one step (all or nothing; no room for what it gives: refused, nothing taken) */
  E.exchange = (id, choice, o) => {
    o = o || {}; const x = exOf(id), times = timesOf(o);
    if (!x) return { ok: false, why: 'none' };
    choice = choice || (x.out.length === 1 ? x.out[0] : null); if (x.out.indexOf(choice) < 0) return { ok: false, why: 'choice' };
    if (!AF.tx || !E.eco()) return { ok: false, why: 'save' };
    let paid = null, no = ''; const got = [[choice, outOf(x, choice) * times]];
    const tx = o.tx || AF.tx.next('ex'), r = AF.tx.grant(tx, () => {
      const need = x.in.map(q => [q[0], q[1] * times]), plan = payPlan({ in: need }, choice, o.pay, o.keep); if (!plan || !plan.every(q => E.have(q[0]) >= q[1])) { no = 'short'; return false; }
      if (!E.fits(E.norm(got))) { no = 'full'; return false; }
      plan.forEach(q => E.put(q[0], -q[1])); got.forEach(q => E.put(q[0], q[1])); paid = plan; });
    if (r.ok) AF.emit('af:exchange', { tx, id, paid, got });
    return { ok: !!r.ok, tx, paid, got, why: r.ok ? '' : r.dup ? 'dup' : no || 'save' };
  };

  /* ---- the Refit (proposed; behind AF_ECON.REFIT): what one step asks, by slot and rarity ---- */
  E.REFIT_STEPS = 5;
  E.refitNeed = (slot, r) => { const own = slot === 'armour' ? 'af_polish' : 'af_resin', out = [['any:part:' + slot, 2 + r, 'use'], ['af_fibre', 2 + r, 'use'], [own, 1 + (r >> 1), 'use'], ['af_stone', 1 + r, 'use']]; if (r >= 3) out.push(['any:ref:' + slot, r - 2, 'use']); out.push(['cur:coins', 250 * (r + 1), 'use']); return out; };

  /* ---- the live game's tables ---- */
  E.live = () => { const T = (f, d) => { try { return f(); } catch (e) { return d; } };
    return { WEP_DEFS: T(() => WEP_DEFS, []), WEP_FAM: T(() => WEP_FAM, {}), WEP_FAM_ORDER: T(() => WEP_FAM_ORDER, []), WEP_MATS: T(() => WEP_MATS, []), wepNeedNext: T(() => wepNeedNext, null), maxRank: T(() => WEP_CFG.maxRank, 10),
      STAGES: T(() => STAGES, []), GEMS: T(() => GEMS, {}), EVO_CRYSTALS: T(() => EVO_CRYSTALS, 0), FUSION_COST: T(() => FUSION_COST, 0), fuseStonesFor: T(() => fuseStonesFor, null), STONE_PACKS: T(() => STONE_PACKS, []),
      ASCEND: T(() => ASCEND, []), ANIMAS: T(() => Object.keys(ANIMAS).map(id => ({ id, name: ANIMAS[id].name, gem: ANIMAS[id].gem })), []), ANIMA_SIGIL: T(() => ANIMA_SIGIL, 0),
      CARD_MAX_LV: T(() => CARD_MAX_LV, 0), CARDS: T(() => CARD_IDS.length, 0), DLV_MAX: T(() => DLV_MAX, 0), dunXpNeed: T(() => dunXpNeed, null), ACC_R: T(() => ACC_R.map(r => ({ id: r.id, name: r.name })), []), ACC_MAIN: T(() => ACC_MAIN, {}),
      ARM: T(() => Object.keys(ARM_BY_ID).map(id => ({ id, name: ARM_BY_ID[id].name, r: ARM_BY_ID[id].r == null ? -1 : ARM_BY_ID[id].r })), []), HG: T(() => HG_ALL.map(h => ({ id: h.id, name: h.name, r: h.r })), []),
      FORGE: T(() => FORGE_GRADES.map(g => ({ id: g.id, name: g.name, scrap: g.scrap, coins: g.coins })), []), BLANK: T(() => [BLANK_COST, MEGA_COST], [0, 0]) }; };
  /* every upgrade recipe of the live game: [{ id, group, item, ids, rank, needs: [[id, n, 'use' | 'req']], src, live }] */
  E.recipes = G => {
    const out = [], R = (o) => out.push(Object.assign({ live: true, ids: [] }, o));
    /* weapons: every definition, every rank; identical needs within a family are one row naming its weapons */
    for (const f of G.WEP_FAM_ORDER) { const defs = G.WEP_DEFS.filter(d => d.f === f), fam = (G.WEP_FAM[f] && (G.WEP_FAM[f].plural || G.WEP_FAM[f].name)) || f;
      for (let k = 1; k <= G.maxRank; k++) { const by = new Map();
        for (const d of defs) { const N = G.wepNeedNext({ d: d.id, k: k - 1 }); if (!N) continue; const needs = Object.keys(N.mats).map(m => ['wmat:' + m, N.mats[m], 'use']).concat([['cur:coins', N.coins, 'use'], ['cur:crystals', N.crystals, 'use']]), key = JSON.stringify(needs); if (!by.has(key)) by.set(key, { needs, ids: [], stars: new Set() }); by.get(key).ids.push(d.id); by.get(key).stars.add(d.s); }
        by.forEach(v => { const s = Array.from(v.stars).sort(); R({ id: 'wep.' + f + '.' + (s[0] >= 6 ? '6' : 'n') + '.' + k, group: 'weapon', item: fam + ' ' + (s.length > 1 ? s[0] + '\u2605\u2013' + s[s.length - 1] + '\u2605' : s[0] + '\u2605'), ids: v.ids, rank: '+' + (k - 1) + ' \u2192 +' + k, needs: v.needs, src: '03c-weapons.js wepNeedNext / wepUpgrade' }); }); } }
    /* pets: evolution (the six stage gems), level, bond, fusion */
    for (let n = 2; n < G.STAGES.length; n++) { const S = G.STAGES[n]; R({ id: 'evo.' + n, group: 'pet', item: 'Evolution to ' + S.name, rank: 'stage ' + (n - 1) + ' \u2192 ' + n, needs: [['gem:' + S.gem, 1, 'use'], ['cur:crystals', G.EVO_CRYSTALS, 'use'], ['req:bond', S.bond, 'req']], src: '04-state.js evoStatusOf / 09-ui.js evolve' }); }
    R({ id: 'pet.level', group: 'pet', item: 'Pet level', rank: '1 \u2192 ' + G.DLV_MAX, needs: [['req:xp', 0, 'req']], src: '02d-cards.js dunXpNeed / 20b gainXP', note: 'experience only: ' + (G.dunXpNeed ? 'level L asks ' + G.dunXpNeed(1) + ' at 1, ' + G.dunXpNeed(100) + ' at 100, ' + G.dunXpNeed(G.DLV_MAX - 1) + ' at ' + (G.DLV_MAX - 1) : '') });
    R({ id: 'pet.fuse', group: 'pet', item: 'Fusion (pet enhancement)', rank: 'two pets', needs: [['cur:fusionStones', G.fuseStonesFor ? G.fuseStonesFor(2) : 1, 'use']], src: '07c-fusion.js; 03-items.js fuseStonesFor', note: 'a group fusion of 3\u20136 pets asks ' + (G.fuseStonesFor ? G.fuseStonesFor(3) : 2) + ' stones, 7 or more ' + (G.fuseStonesFor ? G.fuseStonesFor(7) : 3) + '; a stone is sold for ' + G.FUSION_COST + ' crystals' + (G.STONE_PACKS.length ? ' (packs: ' + G.STONE_PACKS.map(p => p.stones + ' for ' + p.cost).join(', ') + ')' : '') });
    /* ability cards: a level is a duplicate of the card */
    for (let k = 2; k <= G.CARD_MAX_LV; k++) R({ id: 'card.' + k, group: 'pet', item: 'Ability card (' + G.CARDS + ' cards)', rank: 'level ' + (k - 1) + ' \u2192 ' + k, needs: [['dup:card', 1, 'use']], src: '02d-cards.js grantCard', note: 'a duplicate of the same card (gift boxes, boss chests)' });
    /* Animas: ascension */
    for (let k = 2; k < G.ASCEND.length; k++) { const C = G.ASCEND[k]; if (!C) continue; const by = new Map(); for (const A of G.ANIMAS) { if (!by.has(A.gem)) by.set(A.gem, []); by.get(A.gem).push(A.name); }
      by.forEach((names, gem) => { const needs = [['gem:' + gem, C.gems, 'use']]; if (C.star) { if (gem === 'starstone') needs[0][1] += C.star; else needs.push(['gem:starstone', C.star, 'use']); } needs.push(['cur:crystals', C.crystals, 'use']); R({ id: 'anima.' + gem + '.' + k, group: 'anima', item: 'Anima ascension (' + names.join(', ') + ')', rank: 'form ' + (k - 1) + ' \u2192 ' + k, needs, src: '07e-animas.js ascendAnima; 02e ASCEND' }); }); }
    /* armour and headgear: the live game has no upgrade; the Refit when the switch is on */
    const ranks = G.ACC_R.length;
    for (const [slot, list, file] of [['armour', G.ARM, '03b2-armour.js / 03b2b-armour30.js'], ['headgear', G.HG, '03b3-headgear.js / 03b3b-headgear40.js']]) {
      R({ id: slot + '.none', group: slot, item: up(slot) + ' (' + list.length + ' designs, ' + ranks + ' rarities)', rank: 'every rank', needs: [], src: file, note: 'NO upgrade recipe exists in the live game: a piece\u2019s rarity and roll are fixed when it drops' });
      if (E.REFIT) for (let r = 0; r < ranks; r++) R({ id: slot + '.refit.' + r, group: slot, item: up(slot) + ' Refit, ' + G.ACC_R[r].name + ' (' + list.filter(d => d.r === r).length + ' designs)', ids: list.filter(d => d.r === r).map(d => d.id), rank: 'each of ' + E.REFIT_STEPS + ' steps', needs: E.refitNeed(slot, r), src: '30i3 AF_ECON.refitNeed (proposed; switch AF_ECON.REFIT)', live: false, note: 'raises the piece\u2019s own roll by a fifth of its rarity\u2019s band, never its rarity' }); }
    return out;
  };
  const up = s => s.charAt(0).toUpperCase() + s.slice(1);

  /* ---- what the forest gives again and again ---- */
  E.SOURCES = [
    { id: 'ore', name: 'ordinary seam', what: '120 seams, back in ' + Y.oreS + ' s: 2 gems of its element, 1 upgrade stone; every third harvest a catalyst', gives: E.ofKind('gem', 1).concat(['af_stone', 'af_cat']), pass: 1 },
    { id: 'rich', name: 'rich seam', what: '24 seams, back in ' + Y.richS + ' s: 4 flawless gems of its element, 1 upgrade stone, 1 high-grade catalyst', gives: E.ofKind('gem', 2).concat(['af_stone', 'af_cat2']), pass: 1 },
    { id: 'kill', name: 'a regular defeated', what: '880 home slots, back in 90\u2013114 s: its species\u2019 part and 1 binding fibre, a second part 1 time in 4; every fifth kill a refined part of that slot to choose', gives: E.ofKind('part').concat(E.ofKind('ref'), ['af_fibre']), pass: 1 },
    { id: 'boss', name: 'a mini-boss defeated', what: '3 roam at a time, replaced 120\u2013180 s after a kill: its trophy, 3 catalysts, 4 ordinary parts to choose', gives: E.ofKind('trophy').concat(['af_cat'], E.ofKind('part')), pass: 1 },
    { id: 'herb', name: 'herb patch', what: '36 patches, back in ' + 2 * Y.gatherS + ' s: leaf polish (and the herbs along the passages)', gives: ['af_polish'], pass: 1 },
    { id: 'fungus', name: 'mushroom patch', what: '36 patches, back in ' + 2 * Y.gatherS + ' s: cap resin (and the mushrooms along the passages)', gives: ['af_resin'], pass: 1 },
  ];
  /* what the game itself already gives (for the report's fallback column; none of it is changed) */
  E.EXISTING = {
    'wmat:iron': 'drops: any monster 10%, elites, mini bosses 2\u20133, bosses 3\u20135 (wepMatRoll)', 'wmat:moon': 'the same drops from floor 6', 'wmat:sky': 'the same drops from floor 14', 'wmat:ember': 'mini bosses and bosses from floor 22', 'wmat:star': 'bosses only, from floor 30',
    'gem:quartz': 'cleared rift stages 40%, bosses, gates (gemDrops)', 'gem:amethyst': 'cleared rift stages 40%, bosses, gates (gemDrops)', 'gem:citrine': 'cleared rift stages 40%, bosses, gates (gemDrops)', 'gem:emerald': 'cleared rift stages 40%, bosses, gates (gemDrops)', 'gem:sapphire': 'cleared rift stages 40%, bosses, gates (gemDrops)', 'gem:starstone': 'bosses (5\u201320%), first seals, Super Fiends, Anima gates',
    'cur:coins': 'every fight (the engine\u2019s own coin drops, in the forest too), town', 'cur:crystals': 'the game\u2019s own currency: 5 a cleared stage, first clears, rewards, the store. The forest neither grants nor sells it',
    'cur:fusionStones': 'the store: 500 crystals a stone, packs', 'req:bond': 'care, meals, heart tarts; a third of a level a cleared stage', 'req:xp': 'every kill (the engine\u2019s own gainXP, in the forest too), level foods', 'dup:card': 'gift boxes, boss chests',
  };

  /* ---- the effort model: minutes of play a unit, from the yields, the timers and the survey's distances ---- */
  E.MODEL = { speed: 4.3, mineS: Y.hits[2] + 0.6, oreDetour: 10, killS: 10, slotRefillS: 102, bossS: 300 };
  let LAPS = null;
  /* a closed walk round a district's twelve seam pads on the ground graph (nearest neighbour, then 2-opt), with the mining */
  E.laps = () => { if (LAPS) return LAPS; LAPS = D.districts.map(z => { const ps = 'ABCDEFGHIJKL'.split('').map(k => z.pad0 + AF.PADS.indexOf(k)), n = ps.length, dm = ps.map(a => ps.map(b => (a === b ? 0 : (AF.route(a, b) || { len: 1e6 }).len)));
      let tour = [0]; const left = new Set(ps.map((_, i) => i)); left.delete(0); while (left.size) { const a = tour[tour.length - 1]; let best = -1; left.forEach(i => { if (best < 0 || dm[a][i] < dm[a][best]) best = i; }); tour.push(best); left.delete(best); }
      const len = t => t.reduce((s, a, i) => s + dm[a][t[(i + 1) % n]], 0); let improved = true; while (improved) { improved = false; for (let i = 1; i < n - 1; i++) for (let j = i + 1; j < n; j++) { const t2 = tour.slice(0, i).concat(tour.slice(i, j + 1).reverse(), tour.slice(j + 1)); if (len(t2) < len(tour) - 1e-9) { tour = t2; improved = true; } } }
      const tiles = len(tour) + n * E.MODEL.oreDetour; return { d: z.id, name: z.name, tiles: Math.round(tiles), lapS: Math.round(tiles / E.MODEL.speed + n * E.MODEL.mineS) }; }); return LAPS; };
  /* units a minute of each forest item, the best district for it */
  E.rates = () => { const M = E.MODEL, L = E.laps(), rate = {}, bump = (id, v) => { if (!(rate[id] >= v)) rate[id] = v; }, pool = {};
    const sites = AF.sites(), slots = AF.slots();
    for (const z of L) { const mine = sites.filter(s => s.d === z.d), Cn = Math.max(z.lapS, Y.oreS) / 60, Cr = Math.max(z.lapS, Y.richS) / 60, r = {};
      const add = (id, v) => { r[id] = (r[id] || 0) + v; };
      for (const s of mine) { if (s.rich) { add(E.gemOf(s.el, 2), Y.richGems / Cr); add('af_stone', 1 / Cr); add('af_cat2', 1 / Cr); } else { add(E.gemOf(s.el, 1), Y.gems / Cn); add('af_stone', 1 / Cn); add('af_cat', 1 / (Y.catEvery * Cn)); } }
      for (const id in r) bump(id, r[id]);
      for (const p in E.POOLS) { const v = E.POOLS[p].reduce((s, id) => s + (r[id] || 0), 0); if (v > 0 && !(pool[p] >= v)) pool[p] = v; }
      /* kills of one species here: as fast as the model fights, no faster than its slots refill */
      D.species.forEach((sp, i) => { const n = slots.filter(s => s.d === z.d && s.hab.sp === i).length; if (!n) return; const kpm = Math.min(60 / M.killS, n * 60 / M.slotRefillS); bump(E.partOf(i), kpm * (1 + Y.part2)); bump('af_fibre', kpm); bump('kill:' + sp.slot, kpm); }); }
    const kpm = 60 / M.killS; bump('af_fibre', kpm); bump('any:part', kpm * (1 + Y.part2)); bump('boss', 60 / M.bossS);
    D.species.forEach((sp, i) => { const id = E.partOf(i); pool['any:part:' + sp.slot] = Math.max(pool['any:part:' + sp.slot] || 0, rate[id] || 0); pool['any:ref:' + sp.slot] = Math.max(pool['any:ref:' + sp.slot] || 0, (rate['kill:' + sp.slot] || 0) / Y.refEvery); rate[E.refOf(i)] = Math.max(rate[E.refOf(i)] || 0, (rate['kill:' + sp.slot] || 0) / Y.refEvery); });
    pool['any:part'] = Math.max(pool['any:part'] || 0, kpm * (1 + Y.part2)); pool['any:trophy'] = 60 / M.bossS;
    /* a boss: its catalysts, the chosen parts; a given boss's trophy when three of the seven roam */
    rate.af_cat = Math.max(rate.af_cat || 0, Y.bossCats * 60 / M.bossS); D.bosses.forEach((b, i) => { rate[E.trophyOf(i)] = (60 / M.bossS) * 3 / 7; });
    /* (gathering: three patches of a kind a district, one lap) */
    const lap = Math.min.apply(null, L.map(z => Math.max(z.lapS, 2 * Y.gatherS))) / 60; rate.af_polish = 3 / lap; rate.af_resin = 3 / lap;
    for (const k in rate) if (k.indexOf('kill:') === 0 || k === 'boss') delete rate[k];
    return { rate, pool }; };
  /* minutes a unit of everything a recipe can ask: the direct yield, or the cheapest exchange into it, to a fixed point */
  E.effort = () => { const { rate, pool } = E.rates(), cost = {}, how = {};
    for (const id in rate) if (rate[id] > 0) { cost[id] = 1 / rate[id]; how[id] = { src: true }; }
    for (const p in pool) if (pool[p] > 0) { cost[p] = 1 / pool[p]; how[p] = { src: true }; }
    const refresh = () => { for (const p in E.POOLS) { const m = Math.min.apply(null, E.POOLS[p].map(id => (cost[id] != null ? cost[id] : Infinity))); if (m < (cost[p] != null ? cost[p] : Infinity)) { cost[p] = m; how[p] = { src: true }; } } };
    for (let pass = 0; pass < 40; pass++) { let moved = false; refresh();
      for (const x of EX) { let c = 0; for (const [id, n] of x.in) { if (cost[id] == null) { c = Infinity; break; } c += cost[id] * n; } if (!isFinite(c)) continue;
        for (const o of x.out) { const v = c / ((x.outN && x.outN[o]) || x.n); if (cost[o] == null || v < cost[o] - 1e-12) { cost[o] = v; how[o] = { ex: x.id }; moved = true; } } }
      if (!moved) break; }
    return { cost, how, rate, pool }; };

  /* ---- coverage ---- */
  const BANDS = [[1, 11], [12, 27], [28, 43], [44, 59], [60, 200]];   /* (the pet levels at which the smith's five materials begin to drop elsewhere: floors 1, 6, 14, 22, 30 at two levels a floor) */
  E.coverage = (recipes, o) => {
    o = o || {}; const srcs = (o.sources || E.SOURCES), exs = (o.ex || EX), pools = E.POOLS;
    /* reach: item -> { via: source ids, ex: exchange ids, L: lowest party level it opens at } by repeated expansion */
    const reach = new Map(), mark = (id, k, v, L) => { let r = reach.get(id); if (!r) { r = { src: [], ex: [], L: Infinity, built: 9 }; reach.set(id, r); } if (r[k].indexOf(v) < 0) r[k].push(v); if (L < r.L) { r.L = L; return true; } return false; };
    for (const s of srcs) for (const id of s.gives) { mark(id, 'src', s.id, s.minL || 1); }
    const poolL = p => Math.min.apply(null, pools[p].map(id => (reach.has(id) ? reach.get(id).L : Infinity)));
    const lvl = id => (pools[id] ? poolL(id) : reach.has(id) ? reach.get(id).L : Infinity);
    for (let pass = 0, moved = true; moved && pass < 200; pass++) { moved = false;
      for (const x of exs) { const L = Math.max.apply(null, x.in.map(q => lvl(q[0])).concat([x.minL || 1])); if (!isFinite(L)) continue; for (const out of x.out) { const had = reach.has(out) && reach.get(out).ex.indexOf(x.id) >= 0; if (mark(out, 'ex', x.id, L) || !had) moved = true; } } }
    const made = new Set(); for (const x of exs) for (const out of x.out) made.add(out);
    const problems = [], rows = [];
    const CUR = { 'cur:crystals': 'currency', 'cur:coins': 'soft' };
    for (const r of recipes) for (const [id, n, role] of r.needs) {
      const L = lvl(id), ok = isFinite(L); let cls = ok ? 'forest' : CUR[id] || (role === 'req' ? 'requirement' : made.has(id) ? 'circular' : 'missing');
      if (id === 'dup:card' && reach.has('af_page')) cls = 'forest';   /* (the upgrade-only equivalent stands in for the duplicate) */
      if (cls === 'missing' || cls === 'circular') problems.push({ kind: cls, recipe: r.id, id, n });
      if (cls === 'forest') for (const b of BANDS) if (lvl(id === 'dup:card' ? 'af_page' : id) > b[0]) problems.push({ kind: 'band', recipe: r.id, id, band: b });
      rows.push({ recipe: r.id, id, n, role, cls });
    }
    return { reach, rows, problems, bands: BANDS };
  };

  /* ---------- the module ---------- */
  AF.mod('economy', (X, made) => {
    const H = E.harvest(X, made);
    const ICONS = new Map();
    const iconURL = id => { if (ICONS.has(id)) return ICONS.get(id); let u = ''; try { const cv = document.createElement('canvas'); cv.width = cv.height = 72; E.icon(cv.getContext('2d'), id, 36, 36, 26); u = cv.toDataURL(); } catch (e) {} ICONS.set(id, u); return u; };
    const ic = id => `<img alt="" width="24" height="24" style="vertical-align:middle;margin-right:6px" src="${iconURL(id)}">`;
    /* the plain bag (pass 1): what the party carries of the forest's own, and the rewards that wait for a choice */
    function bagHTML() { const e = E.eco(), inv = e ? E.ORDER.filter(id => e.inv[id] > 0) : [], ch = E.choices();
      const row = id => `<div class="af-camp"><div><b>${ic(id)}${esc(E.name(id))}</b></div><span class="mono">${e.inv[id]}</span></div>`;
      const pick = c => `<div class="af-camp"><div><b>${c.kind === 'boss' ? 'A boss\u2019s parts' : 'A refined part'}</b><small>Choose ${c.n} of one kind</small><div class="af-svc">${c.opts.map(id => `<button class="btn" type="button" data-afe="choose" data-i="${c.i}" data-id="${id}">${ic(id)}${c.n > 1 ? c.n + ' \u00d7 ' : ''}${esc(E.name(id))}</button>`).join('')}</div></div></div>`;
      return `<div class="ar-card af-pause af-travel"><p class="eyebrow">Ancient Forest \u00b7 field bag</p><h2>Field bag</h2>
        ${ch.length ? `<p class="note">Rewards waiting for your choice.</p><div class="af-camps">${ch.map(pick).join('')}</div>` : ''}
        ${inv.length ? `<div class="af-camps">${inv.map(row).join('')}</div>` : '<p class="note">Nothing gathered yet. Ore, parts and trophies from the forest are kept here.</p>'}
        ${e && e.inbox.length ? `<p class="note">${e.inbox.length} ${e.inbox.length > 1 ? 'deliveries' : 'delivery'} waiting in the inbox for room in the bag.</p>` : ''}
        <div class="ar-row"><button class="btn" type="button" data-af="back">Back</button></div></div>`; }
    let offClick = null, offEx = null;
    const api = {
      items: E.ITEMS, have: E.have, grant: E.grant, spend: (tx, list) => E.spend(tx, list).ok, claim: E.claim, choices: E.choices, choose: E.choose, inbox: () => { const e = E.eco(); return e ? e.inbox.length : 0; },
      site: H.site, sites: () => H.sites, mine: H.mine, canMine: H.canMine, why: H.why, mining: H.mining, nearest: H.nearest, cancelMine: H.cancel,
      patch: () => null,                                    /* (gather patches: pass 2) */
      recipes: () => E.recipes(E.live()), coverage: () => E.coverage(E.recipes(E.live())), effort: E.effort, exchange: E.exchange, quote: E.quote,
      pin: () => false, pinned: () => null,                 /* (pins: pass 2) */
      bagHTML,
      engine: { onKill: H.onKill },
      start() { H.start();
        const camp = made.camp; if (camp && camp.service) camp.service({ key: 'afbag', label: 'Field bag', note: 'What you have gathered, and rewards to choose', ready: () => true, open() { if (typeof arcPanel !== 'undefined' && arcPanel) arcPanel.innerHTML = bagHTML(); } });
        if (E.exchangeScreen) offEx = E.exchangeScreen(X, made, id => `<img alt="" width="30" height="30" src="${iconURL(id)}">`);   /* (v635 P2-exchange: 30i5) */
        if (typeof arcPanel !== 'undefined' && arcPanel) { const fn = ev => { const b = ev.target.closest('[data-afe]'); if (!b) return; if (b.dataset.afe === 'choose') { const r = E.choose(+b.dataset.i, b.dataset.id); try { (r.ok ? sfx.chirp : sfx.wrong)(); } catch (e) {} arcPanel.innerHTML = bagHTML(); } }; arcPanel.addEventListener('click', fn); offClick = () => arcPanel.removeEventListener('click', fn); } },
      update(dt) { H.update(dt); }, slow(dt) { H.slow(dt); }, key: H.key, tap: H.tap, ents: H.ents,
      destroy() { H.destroy(); if (offClick) { offClick(); offClick = null; } if (offEx) { offEx(); offEx = null; } },
    };
    return api;
  });
})();
