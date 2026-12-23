// (AF-econ, W6) Ancient Forest: the ingredient coverage report and its proof. Node only:   node tests/_forest-econ-recipes.js
// The report is generated from the game's own source (tools/forest-recipes.js); this test regenerates it, compares it with the
// committed docs/FOREST-RECIPES.md byte for byte, and FAILS on any missing consumable, any circular dependency without a
// source and any level band a path is closed to. It also proves the three failures are really caught (each is provoked).
const fs = require('fs'), path = require('path');
const ROOT = path.resolve(__dirname, '..'), T = require(path.join(ROOT, 'tools/forest-recipes.js'));
let n = 0, bad = 0; const ok = (c, msg) => { n++; if (!c) { bad++; console.log('FAIL', msg); } };
const b = T.build(), G = b.G, E = b.E, R = b.recipes, by = id => R.find(r => r.id === id);

/* ---- the report is the committed one ---- */
{ const f = path.join(ROOT, 'docs/FOREST-RECIPES.md'), old = fs.existsSync(f) ? fs.readFileSync(f, 'utf8') : '';
  ok(old === b.text, 'docs/FOREST-RECIPES.md is what the tool generates today (run node tools/forest-recipes.js): ' + old.length + ' vs ' + b.text.length);
  ok(T.build().text === b.text, 'generated twice: the same bytes'); }

/* ---- the truth, read from the live tables ---- */
ok(G.WEP_DEFS.length === 60 && G.WEP_FAM_ORDER.join() === 'bs,cl,dd,sp,sa,an' && G.WEP_FAM_ORDER.every(f => G.WEP_DEFS.filter(d => d.f === f).length === 10), 'sixty weapons, six families of ten, the Anklets among them');
ok(G.maxRank === 10 && G.WEP_MATS.map(m => m.id).join() === 'iron,moon,sky,ember,star', 'ten ranks; the smith\'s five materials by their real ids');
{ let rows = 0; for (const d of G.WEP_DEFS) for (let k = 0; k < 10; k++) { const N = G.wepNeedNext({ d: d.id, k }), r = R.find(q => q.group === 'weapon' && q.ids.includes(d.id) && q.rank === '+' + k + ' \u2192 +' + (k + 1));
    const same = r && N && N.coins === 1000 && N.crystals === 10 * (k + 1) && Object.keys(N.mats).every(m => r.needs.some(q => q[0] === 'wmat:' + m && q[1] === N.mats[m])) && r.needs.length === Object.keys(N.mats).length + 2; if (same) rows++; }
  ok(rows === 600, 'every weapon and every rank (600) is in the report with wepNeedNext\'s own numbers: ' + rows);
  ok(G.wepNeedNext({ d: 'BS01', k: 10 }) === null, 'no rank past +10');
  const six = G.WEP_DEFS.find(d => d.s === 6), five = G.WEP_DEFS.find(d => d.s === 5 && d.f === six.f); ok(G.wepNeedNext({ d: six.id, k: 9 }).mats.star === 3 && G.wepNeedNext({ d: five.id, k: 9 }).mats.star === 2, 'a six-star asks more (the last rank: 3 Dragonstar Hearts against 2)'); }
ok(G.STAGES.length === 8 && [2, 3, 4, 5, 6, 7].every(s => by('evo.' + s) && by('evo.' + s).needs[0][0] === 'gem:' + G.STAGES[s].gem && by('evo.' + s).needs[1][1] === 500 && by('evo.' + s).needs[2][1] === G.STAGES[s].bond), 'six evolutions: the six stage gems, 500 crystals each, the bond level required');
ok(Object.keys(G.GEMS).join() === 'quartz,amethyst,citrine,emerald,sapphire,starstone', 'the six stage gems by their real ids');
ok(by('pet.fuse').needs[0][0] === 'cur:fusionStones' && G.FUSION_COST === 500 && G.fuseStonesFor(2) === 1 && G.fuseStonesFor(6) === 2 && G.fuseStonesFor(7) === 3, 'fusion: Fusion Stones, 500 crystals a stone in the store');
ok(G.ARM.length === 73 && G.HG.length === 72 && G.ACC_R.length === 6, 'armour 73 designs, headgear 72, six rarities: ' + G.ARM.length + ' / ' + G.HG.length);
ok(by('armour.none').needs.length === 0 && by('headgear.none').needs.length === 0, 'armour and headgear: reported as having NO live recipe');
ok(b.writes.every(w => !/upgrade|refit|enhance/i.test(w.line)), 'no statement in the live game raises a piece\'s roll or rarity as an upgrade (' + b.writes.length + ' writes listed, all making, cleaning or migrating a piece)');
ok(G.ANIMAS.length === 13 && R.filter(r => r.group === 'anima').length === 8, 'thirteen Animas, ascension by their four gems, two steps');
ok(G.CARD_MAX_LV === 5 && R.filter(r => /^card\./.test(r.id)).length === 4, 'ability cards: four levels, a duplicate each');
ok(G.DLV_MAX === 200, 'the level cap is the game\'s own (200), untouched');

/* ---- the decisions ---- */
{ const cr = b.cov.rows.filter(r => r.id === 'cur:crystals');
  ok(cr.length > 0 && cr.every(r => r.cls === 'currency'), 'crystals: listed in every recipe that asks them, as an existing currency, never a gap (' + cr.length + ' rows)');
  ok(E.SOURCES.every(s => !s.gives.includes('cur:crystals')) && E.EX.every(x => !x.out.includes('cur:crystals') && !x.out.includes('cur:coins') && !x.in.some(q => q[0] === 'cur:crystals')), 'no source and no exchange gives crystals or coins, none asks crystals');
  ok(E.EX.every(x => x.out.every(o => E.ITEMS[o] || /^(gem|wmat):|^cur:fusionStones$/.test(o))), 'the exchange gives only materials: no pet, no equipment, no premium currency');
  const g1 = E.EX.find(x => x.id === 'gem1'), g2 = E.EX.find(x => x.id === 'gem2');
  ok(g1.in[0][1] === 3 && g1.n === 1 && ['gem:quartz', 'gem:amethyst', 'gem:citrine'].every(k => g1.out.includes(k)) && !g1.out.includes('gem:emerald') && g2.in[0][1] === 3 && ['gem:emerald', 'gem:sapphire'].every(k => g2.out.includes(k)) && !g2.out.includes('gem:starstone'), 'gems 3 : 1 by matching grade (ordinary: quartz, amethyst, citrine; flawless: emerald, sapphire); never a Starstone');
  ok(E.EX.find(x => x.id === 'part').in[0][1] === 4 && E.EX.find(x => x.id === 'fibre').in[0][1] === 8 && E.EX.find(x => x.id === 'cat').in[0][1] === 3 && E.EX.find(x => x.id === 'fuse').in[0][1] === 5, 'the brief\'s ratios: 4 parts, 8 fibres, 3 catalysts, 5 catalysts a Fusion Stone');
  ok(E.EX.filter(x => x.out.includes('gem:starstone')).map(x => x.id).join() === 'trophy', 'Starstones only through a trophy');
  /* the Refit: behind one switch, no crystals, never a rarity */
  const refit = R.filter(r => /\.refit\./.test(r.id)); ok(refit.length === 12 && refit.every(r => !r.live && !r.needs.some(q => q[0] === 'cur:crystals')), 'the Refit: twelve proposed rows (two slots, six rarities), no crystals');
  const off = T.build({ refit: false }); ok(!off.recipes.some(r => /\.refit\./.test(r.id)) && off.recipes.some(r => r.id === 'armour.none') && off.problems.length === 0 && /Slots with no live recipe: armour, headgear \(reported as "no recipe exists"\)/.test(off.text), 'AF_ECON.REFIT off: no Refit anywhere, the slots reported as having no recipe, still no gap'); }

/* ---- coverage ---- */
ok(b.problems.length === 0, 'no missing consumable, no circular dependency without a source, no closed level band: ' + JSON.stringify(b.problems.slice(0, 5)));
{ const use = b.cov.rows.filter(r => r.role === 'use' && r.cls !== 'currency' && r.cls !== 'soft'); ok(use.length > 250 && use.every(r => r.cls === 'forest'), 'every consumable that is not a currency is reachable from renewable forest yields (' + use.length + ' rows)');
  for (const id of ['wmat:iron', 'wmat:moon', 'wmat:sky', 'wmat:ember', 'wmat:star', 'gem:quartz', 'gem:amethyst', 'gem:citrine', 'gem:emerald', 'gem:sapphire', 'gem:starstone', 'cur:fusionStones']) ok(b.cov.reach.has(id) && b.cov.reach.get(id).L === 1 && isFinite(b.eff.cost[id]) && b.eff.cost[id] > 0, id + ' is reachable from level 1 and has a finite effort: ' + b.eff.cost[id]); }
/* each failure is really caught */
{ const cut = ids => ({ cov: { ex: E.EX.filter(x => !ids.includes(x.id)) } });
  const a = T.build(cut(['cat2', 'trophy'])); ok(a.problems.some(p => p.kind === 'missing' && p.id === 'wmat:star'), 'without a way to a Dragonstar Heart the test fails: missing');
  const c = T.build({ cov: { ex: E.EX.filter(x => !['cat2', 'trophy'].includes(x.id)).concat([{ id: 'loopA', in: [['wmat:star', 2]], out: ['af_ghost'], n: 1 }, { id: 'loopB', in: [['af_ghost', 1]], out: ['wmat:star'], n: 1 }]) } });
  ok(c.problems.some(p => p.kind === 'circular' && p.id === 'wmat:star'), 'a material only two exchanges could make from each other: circular without a source');
  const d = T.build({ cov: { ex: E.EX.map(x => (x.id === 'cat' ? Object.assign({}, x, { minL: 40 }) : x)).filter(x => x.id !== 'wpart3' && x.id !== 'wref' && x.id !== 'trophy') } });
  ok(d.problems.some(p => p.kind === 'band' && p.id === 'wmat:ember' && p.band[0] === 1) && !d.problems.some(p => p.kind === 'band' && p.id === 'wmat:ember' && p.band[0] === 44), 'a path that opens only at level 40: the bands below it are closed, and said so');
  const s = T.build({ cov: { sources: E.SOURCES.filter(q => q.id !== 'kill' && q.id !== 'boss') } }); ok(s.problems.some(p => p.id === 'any:part:armour'), 'no kills, no parts: the Refit\'s parts go missing'); }

/* ---- effort ---- */
{ const L = b.laps; ok(L.length === 12 && L.every(z => z.tiles > 300 && z.tiles < 1200 && z.lapS > 90 && z.lapS < 300), 'a mining circuit of each district from the survey\'s graph: ' + L.map(z => z.lapS).join(' '));
  const c = b.eff.cost; ok(Math.abs(c.af_stone - 1 / (12 / 3)) < 0.2 && c.af_cat > c.af_stone && c['wmat:star'] > c['wmat:sky'] && c['gem:starstone'] >= c['any:trophy'], 'the rarer the input the longer it takes: stone ' + c.af_stone.toFixed(2) + ', catalyst ' + c.af_cat.toFixed(2) + ', star ' + c['wmat:star'].toFixed(2) + ' min');
  /* an exchange never makes something cheaper than what it costs to pay for it */
  ok(E.EX.every(x => x.out.every(o => c[o] <= x.in.reduce((s, q) => s + c[q[0]] * q[1], 0) / ((x.outN && x.outN[o]) || x.n) + 1e-9)), 'an item\'s effort is the cheapest way to it'); }

console.log(bad ? `${bad} of ${n} FAILED` : `ok: ${n} checks`);
process.exit(bad ? 1 : 0);
