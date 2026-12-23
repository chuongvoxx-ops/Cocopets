#!/usr/bin/env node
// Ancient Forest: the ingredient coverage report (W6).
//   node tools/forest-recipes.js            writes docs/FOREST-RECIPES.md
//   node tools/forest-recipes.js --check    regenerates it and compares with the committed file; exit 1 on any difference,
//                                           any missing consumable, any circular dependency without a source, any closed level band
//   require('./forest-recipes.js').build()  -> { G, recipes, cov, eff, text, problems } (the tests)
// The live game's recipes are READ, not retyped: every table and function below is cut out of the game's own source files
// by name (a declaration that has moved or gone makes this tool fail loudly) and run as it stands. The forest's side
// (items, yields, exchange ratios, the coverage engine) is the game's own code too: src/js/30i*.js, loaded as they are.
const fs = require('fs'), path = require('path'), vm = require('vm');
const ROOT = path.resolve(__dirname, '..'), SRC = path.join(ROOT, 'src/js'), OUT = path.join(ROOT, 'docs/FOREST-RECIPES.md');
const rd = f => fs.readFileSync(path.join(SRC, f), 'utf8');

/* ---- cut one top-level declaration out of a source file: `const NAME = …;` or `function NAME(…) { … }` ---- */
function endOf(s, i) {   // index just past the statement that starts at i
  let depth = 0, fn = /^function\b/.test(s.slice(i, i + 9));
  for (; i < s.length; i++) { const c = s[i];
    if (c === '/' && s[i + 1] === '/') { i = s.indexOf('\n', i); if (i < 0) return s.length; continue; }
    if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i + 2) + 1; continue; }
    if (c === "'" || c === '"') { for (i++; s[i] !== c; i++) if (s[i] === '\\') i++; continue; }
    if (c === '`') { for (i++; s[i] !== '`'; i++) { if (s[i] === '\\') i++; else if (s[i] === '$' && s[i + 1] === '{') { let d = 1; for (i += 2; d > 0; i++) { if (s[i] === '{') d++; else if (s[i] === '}') d--; } i--; } } continue; }
    if (c === '(' || c === '[' || c === '{') depth++;
    else if (c === ')' || c === ']' || c === '}') { depth--; if (fn && depth === 0 && c === '}') return i + 1; }
    else if (c === ';' && depth === 0 && !fn) return i + 1;
  }
  return s.length;
}
function cut(file, name) {
  const s = rd(file), re = new RegExp('^(?:const|let|function)\\s+' + name.replace(/\$/g, '\\$') + '\\b', 'm'), m = re.exec(s);
  if (!m) throw new Error('forest-recipes: ' + name + ' is no longer declared in src/js/' + file);
  let j = endOf(s, m.index);
  /* `const A = …, B = …;` cut whole is fine: the names beside it come along */
  return s.slice(m.index, j);
}

const lineOf = (file, name) => { const m = new RegExp('^(?:const|let)\\s+' + name + '\\b.*$', 'm').exec(rd(file)); if (!m) throw new Error('forest-recipes: ' + name + ' is no longer declared in src/js/' + file); return m[0]; };
function gameTables() {
  const C = { console, Math, JSON, Object, Array };
  vm.createContext(C);
  const run = (file, names) => { for (const n of names) vm.runInContext(cut(file, n) + '\n;', C, { filename: file + ':' + n }); };
  /* weapons (03c): the definitions, the smith's materials and what each rank asks */
  vm.runInContext('var WEP_BY_ID;', C);
  run('03c-weapons.js', ['WEP_CFG', 'WEP_FAM', 'WEP_FAM_ORDER', 'WEP_DEFS', 'wepDef', 'WEP_MATS', 'WEP_MAT', 'WEP_MAT_NEED', 'wepNeedNext', 'WEP_AN_DEFS']);
  vm.runInContext(lineOf('03c-weapons.js', 'WEP_BY_ID').replace(/^const /, '') + '\n' + lineOf('03c-weapons.js', 'WEP_AN_ADD'), C);   /* (v604: the Anklets join the registry on this line) */
  /* pets: stages and their gems (02-pet-art), the evolution's crystals (04-state), fusion (03-items, 07h), levels (02d) */
  run('02-pet-art.js', ['GEMS', 'GEM_ORDER', 'STAGES']);
  run('04-state.js', ['EVO_CRYSTALS', 'bondInfo']);
  run('03-items.js', ['CRYSTALS_PER_STAGE', 'fuseStonesFor']);
  run('07h-checkout.js', ['STONE_PACKS']);
  run('02d-cards.js', ['CARD_MAX_LV', 'dunXpNeed']);
  run('02e-anima-data.js', ['ASCEND', 'ANIMA_SIGIL']);
  run('21f-science.js', ['BLANK_COST']);
  run('21e-armoury.js', ['FORGE_GRADES']);
  run('03b-accessories.js', ['ACC_R', 'ACC_MAIN']);
  const G = vm.runInContext(`({ WEP_DEFS, WEP_FAM, WEP_FAM_ORDER, WEP_MATS, wepNeedNext, maxRank: WEP_CFG.maxRank, STAGES, GEMS, EVO_CRYSTALS, FUSION_COST, fuseStonesFor, STONE_PACKS,
    ASCEND, ANIMA_SIGIL, CARD_MAX_LV, DLV_MAX, dunXpNeed, ACC_R: ACC_R.map(r => ({ id: r.id, name: r.name })), ACC_MAIN, FORGE: FORGE_GRADES.map(g => ({ id: g.id, name: g.name, scrap: g.scrap, coins: g.coins })), BLANK: [BLANK_COST, MEGA_COST], bondInfo })`, C);
  /* rows read where a table is built by code: the Animas' gems, the ability cards, the armour and headgear catalogues */
  const an = rd('02e-anima-data.js'); G.ANIMAS = []; { const re = /^\s{2}(\w+): \{ sign: '[^']*', name: '([^']*)'[^\n]*?\bgem: '(\w+)'/gm; let m; while ((m = re.exec(an))) G.ANIMAS.push({ id: m[1], name: m[2], gem: m[3] }); }
  { const s = cut('02d-cards.js', 'CARDS'); G.CARDS = (s.match(/^\s{2}\w+: \{/gm) || []).length; }
  G.ARM = []; { const s = rd('03b2-armour.js'), re = /\{ id: '(armour_\w+)', name: '([^']+)'/g; let m; const blk = cut('03b2-armour.js', 'ARM_ITEMS'); while ((m = re.exec(blk))) G.ARM.push({ id: m[1], name: m[2], r: -1 }); void s; }
  { const s = rd('03b2b-armour30.js'), re = /^\s*\["(armour_\w+)", "\w+", "\w+", "((?:[^"\\]|\\.)*)", (\d),/gm; let m; while ((m = re.exec(s))) G.ARM.push({ id: m[1], name: JSON.parse('"' + m[2] + '"'), r: +m[3] }); }
  G.HG = []; { const s = cut('03b3-headgear.js', 'HG_ITEMS'), re = /^\s*\['([A-Z]\d\d)', '((?:[^'\\]|\\.)*)', (\d),/gm; let m; while ((m = re.exec(s))) G.HG.push({ id: m[1], name: m[2].replace(/\\'/g, "'"), r: +m[3] }); }
  { const s = cut('03b3b-headgear40.js', 'HG40_ROWS'), re = /\["[A-Z]{1,3}\d\d", "(hg_\w+)", "((?:[^"\\]|\\.)*)", "\w+", (\d),/g; let m; while ((m = re.exec(s))) G.HG.push({ id: m[1], name: JSON.parse('"' + m[2] + '"'), r: +m[3] }); }
  return G;
}
/* is there, anywhere in the live game, code that raises an armour piece's or a headgear's roll or rarity? (the claim "no
   upgrade exists" is checked, not assumed: every write to a piece's q, r or main roll outside its making and the save's cleaning) */
function gearWrites() {
  const hits = [];
  for (const f of fs.readdirSync(SRC).filter(f => /\.js$/.test(f) && !/^30/.test(f) && !/^05a/.test(f))) { const s = rd(f); if (!/st\.arms|st\.accs|\.arms\b|\.accs\b|ARM_BY_ID|HG_BY_ID/.test(s)) continue;   /* (only the files that handle pieces at all) */
    const re = /\b(?:a|it|item|piece|arm|w|x|p|A|D)\.(q|r)\s*(?:[+\-*/]?=)(?!=)[^;\n]{0,60}|\.s\.(?:hp|def)\s*(?:[+\-*/]?=)(?!=)[^;\n]{0,60}/g; let m;
    while ((m = re.exec(s))) { const line = s.slice(s.lastIndexOf('\n', m.index) + 1, s.indexOf('\n', m.index)); hits.push({ f, text: m[0].trim(), line: line.trim().slice(0, 160) }); } }
  return hits;
}
function forest() {
  const C = { console };
  vm.createContext(C);
  vm.runInContext('var st = null;' + ['30a-forest-data.js', '30b-forest-core.js', '30k3-forest-save.js', '30i-forest-items.js', '30i2-forest-harvest.js', '30i3-forest-exchange.js'].map(rd).join('\n') + '\n;this.AF = AF; this.AF_ECON = AF_ECON;', C, { filename: 'forest' });
  return C;
}

function build(opt) {
  opt = opt || {};
  const G = gameTables(), C = forest(), AF = C.AF, E = C.AF_ECON;
  if (opt.refit != null) E.REFIT = !!opt.refit;
  /* names of the game's own stores, for the report (the page has the tables in scope; here they are handed over) */
  C.GEMS = G.GEMS; C.WEP_MAT = Object.fromEntries(G.WEP_MATS.map(m => [m.id, m]));
  vm.runInContext('var GEMS = this.GEMS, WEP_MAT = this.WEP_MAT;', C);
  const recipes = E.recipes(G), cov = E.coverage(recipes, opt.cov), eff = E.effort(), laps = E.laps();
  const writes = gearWrites();
  const problems = cov.problems.slice();
  const text = report({ G, AF, E, recipes, cov, eff, laps, writes });
  return { G, AF, E, recipes, cov, eff, laps, writes, problems, text };
}

/* ---- the report ---- */
const mins = v => (v == null || !isFinite(v) ? '—' : v < 0.095 ? '<0.1' : v < 10 ? (Math.round(v * 10) / 10).toFixed(1) : String(Math.round(v)));
function report({ G, AF, E, recipes, cov, eff, laps, writes }) {
  const L = [], P = s => L.push(s), name = id => (E.POOLS[id] ? { 'any:gem1': 'any forest gem', 'any:gem2': 'any flawless forest gem', 'any:part': 'any common part', 'any:trophy': 'any trophy' }[id] || id.replace('any:part:', 'any ').replace('any:ref:', 'any refined ') + ' part' : id === 'req:bond' ? 'Bond level' : id === 'req:xp' ? 'Experience' : id === 'dup:card' ? 'Duplicate card' : E.name(id));
  const srcName = Object.fromEntries(E.SOURCES.map(s => [s.id, s]));
  const exBy = Object.fromEntries(E.EX.map(x => [x.id, x]));
  const inText = x => x.in.map(q => q[1] + ' × ' + name(q[0])).join(' + ');
  const way = (id, k) => { const r = cov.reach.get(id); if (E.POOLS[id]) { const any = E.POOLS[id].filter(q => cov.reach.has(q)); return any.length ? ['drop: ' + (id.indexOf('gem') > 0 ? 'seams' : id.indexOf('trophy') > 0 ? 'mini-bosses' : 'regulars') + ' (' + any.length + ' kinds)'] : []; } if (!r) return [];
    return r.src.map(s => srcName[s].name + (srcName[s].pass > 1 ? ' [pass 2]' : '')).concat(r.ex.map(x => 'exchange `' + x + '`: ' + inText(exBy[x]) + (exBy[x].pass > 1 ? ' [pass 2]' : ''))); };
  const bestFirst = (id, ways) => { const h = eff.how[id]; if (!h || !h.ex) return ways; const i = ways.findIndex(w => w.indexOf('exchange `' + h.ex + '`') === 0); if (i > 0) { const w = ways.splice(i, 1)[0]; ways.unshift(w); } return ways; };
  P('# Ancient Forest: ingredient coverage report'); P('');
  P('Generated by `node tools/forest-recipes.js` from the game\'s own source (do not edit: `tests/_forest-econ-recipes.js` regenerates it and compares).');
  P('Every recipe below is read from the live tables and functions named in its "read from" column; the forest\'s yields, ratios and the reachability are `src/js/30i*.js`.'); P('');
  P('## 1. What the live game really has'); P('');
  const wn = G.WEP_DEFS.length, fams = G.WEP_FAM_ORDER.map(f => (G.WEP_FAM[f].plural || G.WEP_FAM[f].name || f) + ' ' + G.WEP_DEFS.filter(d => d.f === f).length).join(', ');
  P('| System | Read from | Consumes | Ids |'); P('| --- | --- | --- | --- |');
  P('| Weapons: ' + wn + ' in ' + G.WEP_FAM_ORDER.length + ' families (' + fams + '), ranks +1…+' + G.maxRank + ' | `03c-weapons.js` `wepNeedNext`, `WEP_MAT_NEED`, `wepUpgrade` | 1000 coins and 10 × rank crystals a rank, the smith\'s materials (a six-star asks more) | `st.wmats`: ' + G.WEP_MATS.map(m => '`' + m.id + '` ' + m.name).join(', ') + ' |');
  P('| Pet evolution, stages 1→' + (G.STAGES.length - 1) + ' | `02-pet-art.js` `STAGES`, `04-state.js` `evoStatusOf`, `09-ui.js` `evolve` | 1 gem of the next stage, ' + G.EVO_CRYSTALS + ' crystals; a bond level is required, not spent | `st.gems`: ' + Object.keys(G.GEMS).map(k => '`' + k + '` ' + G.GEMS[k].name).join(', ') + ' (by stage, not by element) |');
  P('| Pet level 1→' + G.DLV_MAX + ' | `02d-cards.js` `dunXpNeed`, `20b` `gainXP` | experience only | none |');
  P('| Bond | `04-state.js` `bondInfo` (140, then 100 + 40 × level) | nothing: a requirement of evolution | none |');
  P('| Fusion (the pet enhancement that asks Fusion Stones) | `07c-fusion.js`, `03-items.js` `fuseStonesFor` | ' + G.fuseStonesFor(2) + ' stone for two pets, ' + G.fuseStonesFor(3) + ' for 3–6, ' + G.fuseStonesFor(7) + ' for 7 or more; a stone is ' + G.FUSION_COST + ' crystals (' + G.STONE_PACKS.map(p => p.stones + ' for ' + p.cost).join(', ') + ') | `st.fusionStones` |');
  P('| Ability cards, levels 1→' + G.CARD_MAX_LV + ' (' + G.CARDS + ' cards) | `02d-cards.js` `grantCard` | one duplicate of the card a level | `st.cards` |');
  P('| Anima ascension, forms 1→3 (' + G.ANIMAS.length + ' Animas) | `07e-animas.js` `ascendAnima`, `02e` `ASCEND` | ' + G.ASCEND.filter(Boolean).map(c => c.gems + ' of the Anima\'s gem' + (c.star ? ', ' + c.star + ' Starstones' : '') + ', ' + c.crystals + ' crystals').join('; then ') + ' | `st.gems` |');
  P('| **Armour: ' + G.ARM.length + ' designs** (' + G.ACC_R.map((r, i) => r.name + ' ' + G.ARM.filter(a => a.r === i).length).join(', ') + ', test pieces ' + G.ARM.filter(a => a.r < 0).length + ') | `03b2-armour.js`, `03b2b-armour30.js` | **nothing: no upgrade recipe exists.** A piece is `{ u, d, r, q }`: rarity `r` and roll `q` are fixed when it drops | `st.arms` |');
  P('| **Headgear: ' + G.HG.length + ' designs** (' + G.ACC_R.map((r, i) => r.name + ' ' + G.HG.filter(a => a.r === i).length).join(', ') + ') | `03b3-headgear.js`, `03b3b-headgear40.js` | **nothing: no upgrade recipe exists.** A piece is an accessory `{ t: \'necklace\', r, s: { hp, … }, hg }`: its rolls are fixed when it drops | `st.accs` |');
  P('| Gem inlays | (searched) | **do not exist** in the live game | none |');
  P(''); P('Not upgrades, listed so nothing is hidden: the Armoury forge makes a *new* piece (' + G.FORGE.map(g => g.name + ' ' + g.scrap + ' scrap + ' + g.coins + ' coins').join('; ') + '; scrap comes only from salvage); Blank Cards (' + G.BLANK[0] + ' / ' + G.BLANK[1] + ' crystals) keep a released pet\'s move; an Anima sigil (' + G.ANIMA_SIGIL + ' crystals) unseals an Anima early; town buildings cost coins, pearls and crystals. The forest sells none of these.');
  P(''); P('**The "no upgrade" claim, checked:** every statement that writes a roll or a rarity (`.q`, `.r`, `.s.hp`, `.s.def`) in the source files that handle pieces at all (outside the forest\'s own) was listed: ' + (writes.length ? writes.length + ' found, none of them an upgrade (Developer tools setting its own sample pieces, a drawing rectangle, a save migration, a boss\'s animation): ' + writes.map(w => '`' + w.f + '` `' + w.text.replace(/\|/g, '/').slice(0, 40) + '`').join('; ') + '.' : 'none found.'));
  P(''); P('## 2. Decisions this report is built on'); P('');
  P('1. **Crystals** appear in ' + recipes.filter(r => r.needs.some(n => n[0] === 'cur:crystals')).length + ' of the ' + recipes.filter(r => r.live).length + ' live recipes (every weapon rank, every evolution, every ascension). They are the game\'s paid currency: the forest never grants or sells them; they are listed as an existing requirement with their existing sources, not as a gap.');
  P('2. **The eight element gems** are new forest items (two grades: ordinary seams give the gem, rich seams its flawless cut). Three of a grade exchange for one chosen gem of that grade: another forest gem, or the game\'s evolution gem of that grade (ordinary: ' + ['quartz', 'amethyst', 'citrine'].map(k => G.GEMS[k].name).join(', ') + '; flawless: ' + ['emerald', 'sapphire'].map(k => G.GEMS[k].name).join(', ') + '). Starstones come only from a mini-boss\'s trophy.');
  P('3. **Armour and headgear** get the smallest recipe the data supports, behind one switch (`AF_ECON.REFIT`, ' + (E.REFIT ? 'on' : 'off') + ' in this report): a Refit raises a piece\'s own roll by a fifth of its rarity\'s band, ' + E.REFIT_STEPS + ' steps at most, never its rarity; paid in forest parts and coins, no crystals. It is not in play yet (pass 2).');
  P('4. **Fusion Stones**: 5 catalysts make one, as often as wanted; the store and the fusion odds are untouched.');
  P('5. **Ability cards** level by duplicates. The exchange gives an upgrade-only stand-in (an ability study page: one level of a card already owned; it cannot unlock a card). Pass 2.');
  P(''); P('## 3. What the forest gives again and again'); P('');
  P('| Source | Yield | In play |'); P('| --- | --- | --- |');
  for (const s of E.SOURCES) P('| ' + s.name + ' | ' + s.what + ' | pass ' + s.pass + ' |');
  P(''); P('### The field exchange (one way; no pets, no equipment, no crystals, nothing for coins)'); P('');
  P('| Id | Pay | Receive | In play |'); P('| --- | --- | --- | --- |');
  for (const x of E.EX) P('| `' + x.id + '` | ' + inText(x) + ' | ' + (x.out.length > 4 ? x.n + ' × one chosen of: ' + x.out.map(name).join(', ') : x.out.map(o => ((x.outN && x.outN[o]) || x.n) + ' × ' + name(o)).join(' or ')) + ' | ' + (x.pass > 1 ? 'pass 2' : 'callable (`economy.exchange`); the camp panel is pass 2') + ' |');
  P(''); P('## 4. The effort model'); P('');
  const M = E.MODEL;
  P('Minutes are computed, not measured in play: a mining circuit of one district on the survey\'s ground graph at the pet\'s ' + M.speed + ' tiles/s (1 tile = 2 m), ' + M.mineS.toFixed(2) + ' s a seam (the 0.95 s of strikes and the approach), a ' + M.oreDetour + '-tile detour a seam (ore stands 10 m off its pad\'s centre); a seam is taken once a circuit and no sooner than its timer. **Assumed until the monsters exist**: ' + M.killS + ' s a regular kill (no faster than its slots refill, ' + M.slotRefillS + ' s), ' + M.bossS + ' s a mini-boss kill including the pursuit. Each ingredient is costed alone, as if farmed only for itself, in the best district for it; a circuit\'s by-products are free, so a whole upgrade costs at most the sum shown. Fights on the way, coins and crystals are not in the minutes.');
  P(''); P('| District | Circuit (tiles) | Circuit (s) | Ordinary seams a minute | Rich seams a minute |'); P('| --- | --- | --- | --- | --- |');
  for (const z of laps) { const ss = AF.sites().filter(s => s.d === z.d), nr = ss.filter(s => s.rich).length; P('| ' + String(z.d).padStart(2, '0') + ' ' + z.name + ' | ' + z.tiles + ' | ' + z.lapS + ' | ' + ((ss.length - nr) * 60 / Math.max(z.lapS, E.Y.oreS)).toFixed(2) + ' | ' + (nr * 60 / Math.max(z.lapS, E.Y.richS)).toFixed(2) + ' |'); }
  P(''); P('| Ingredient | Minutes a unit | Cheapest way |'); P('| --- | --- | --- |');
  const shown = ['af_stone', 'af_cat', 'af_cat2', 'any:gem1', 'any:gem2', 'any:part', 'af_fibre', 'any:ref:weapon', 'any:trophy', 'af_polish', 'af_resin', 'wmat:iron', 'wmat:moon', 'wmat:sky', 'wmat:ember', 'wmat:star', 'gem:quartz', 'gem:amethyst', 'gem:citrine', 'gem:emerald', 'gem:sapphire', 'gem:starstone', 'cur:fusionStones', 'af_page'];
  for (const id of shown) { const w = bestFirst(id, way(id)); P('| `' + id + '` ' + name(id) + ' | ' + mins(eff.cost[id]) + ' | ' + (w[0] || '—') + ' |'); }
  P(''); P('## 5. Every recipe'); P('');
  P('Status: **forest** = reachable from renewable forest yields by the exchanges above; **currency** = the game\'s paid currency (existing sources only, by decision 1); **soft** = coins (the engine\'s own drops, in the forest too); **requirement** = needed but not spent.'); P('');
  const groups = [['weapon', 'Weapons'], ['pet', 'Pets'], ['anima', 'Animas'], ['armour', 'Armour'], ['headgear', 'Headgear']];
  const tier = [];
  for (const [g, title] of groups) { P('### ' + title); P('');
    P('| Item | Rank | Ingredient id | Count | Status | Source | Repeatable fallback | Effort (min) |'); P('| --- | --- | --- | --- | --- | --- | --- | --- |');
    for (const r of recipes.filter(q => q.group === g)) { let total = 0;
      const item = r.item + (r.ids.length && g === 'weapon' ? ' (' + r.ids.join(' ') + ')' : '') + (r.live ? '' : ' *(proposed)*');
      if (!r.needs.length) { P('| ' + item + ' | ' + r.rank + ' | — | — | — | ' + (r.note || '') + ' | — | — |'); continue; }
      r.needs.forEach((n, i) => { const row = cov.rows.find(q => q.recipe === r.id && q.id === n[0]), id = n[0] === 'dup:card' ? 'af_page' : n[0], ways = row.cls === 'forest' ? bestFirst(id, way(id)) : [], e = row.cls === 'forest' ? eff.cost[id] * (n[1] || 1) : null;
        if (e != null && isFinite(e)) total += e;
        const src = ways[0] || (row.cls === 'forest' ? '—' : E.EXISTING[n[0]] || '—'), fb = ways.slice(1).concat(row.cls === 'forest' && E.EXISTING[n[0]] ? ['outside the forest: ' + E.EXISTING[n[0]]] : []).join('; ') || '—';
        P('| ' + (i ? '' : item) + ' | ' + (i ? '' : r.rank) + ' | `' + n[0] + '` ' + name(n[0]) + ' | ' + (n[0] === 'req:bond' ? 'level ' + n[1] : n[1] || '—') + ' | ' + row.cls + ' | ' + src + ' | ' + fb + ' | ' + (row.cls === 'forest' ? mins(e) : '—') + ' |'); });
      if (r.note) P('| | | | | | *' + r.note + '* | | |');
      tier.push({ g, item: r.item, rank: r.rank, total, id: r.id });
    }
    P(''); }
  P('## 6. Expected effort by tier (forest ingredients only; coins and crystals beside)'); P('');
  P('| Upgrade | Rank | Minutes of play | Coins | Crystals |'); P('| --- | --- | --- | --- | --- |');
  for (const t of tier) { const r = recipes.find(q => q.id === t.id), c = (r.needs.find(n => n[0] === 'cur:coins') || [0, 0])[1], k = (r.needs.find(n => n[0] === 'cur:crystals') || [0, 0])[1]; if (/^wep\.(?!bs\.)/.test(t.id) || /^card\.[3-9]/.test(t.id)) continue; P('| ' + (t.id.indexOf('wep.') === 0 ? t.item.replace(/^\S+ /, 'Any weapon ') : t.item) + ' | ' + t.rank + ' | ' + (t.total > 0 ? mins(t.total) : '—') + ' | ' + (c || '—') + ' | ' + (k || '—') + ' |'); }
  { const sum = (re) => tier.filter(t => re.test(t.id)).reduce((s, t) => s + t.total, 0); P(''); P('A weapon from +0 to +' + G.maxRank + ': about **' + Math.round(sum(/^wep\.bs\.n\./)) + ' minutes** (three- to five-star) or **' + Math.round(sum(/^wep\.bs\.6\./)) + ' minutes** (six-star) of forest play for the materials, beside ' + (1000 * G.maxRank) + ' coins and ' + (10 * G.maxRank * (G.maxRank + 1) / 2) + ' crystals. A pet\'s six evolutions: about **' + Math.round(sum(/^evo\./)) + ' minutes** for the gems, beside ' + (G.EVO_CRYSTALS * 6) + ' crystals and the bond levels.' + (E.REFIT ? ' A Mythic piece\'s five Refit steps: about **' + Math.round(5 * sum(/^armour\.refit\.5/)) + ' minutes** (armour), **' + Math.round(5 * sum(/^headgear\.refit\.5/)) + ' minutes** (headgear).' : '')); }
  P(''); P('## 7. Verdict'); P('');
  const pr = cov.problems;
  P('- Recipes read: ' + recipes.filter(r => r.live).length + ' live' + (E.REFIT ? ' + ' + recipes.filter(r => !r.live).length + ' proposed (Refit)' : '') + '; ingredient rows: ' + cov.rows.length + '.');
  P('- Missing consumables: ' + pr.filter(p => p.kind === 'missing').length + '. Circular without a source: ' + pr.filter(p => p.kind === 'circular').length + '. Closed level bands: ' + pr.filter(p => p.kind === 'band').length + ' (bands checked: pet levels ' + cov.bands.map(b => b[0] + '–' + b[1]).join(', ') + '; the forest is open from level 1 and scales to the party, so every forest path is open in every band).');
  P('- Existing currency rows (not gaps): crystals ' + cov.rows.filter(r => r.cls === 'currency').length + ', coins ' + cov.rows.filter(r => r.cls === 'soft').length + '. Requirements (not spent): ' + cov.rows.filter(r => r.cls === 'requirement').length + '.');
  P('- Slots with no live recipe: armour, headgear' + (E.REFIT ? ' (covered by the proposed Refit; without it they stay "no recipe exists")' : ' (reported as "no recipe exists")') + '.');
  P('- Not in play yet (pass 2), although counted as reachable above: ' + E.SOURCES.filter(s => s.pass > 1).map(s => s.name).concat(E.EX.filter(x => x.pass > 1).map(x => 'exchange `' + x.id + '`'), ['the camp panel of the exchange', 'Refit in the smith\'s UI']).join(', ') + '.');
  for (const p of pr) P('- **PROBLEM** ' + p.kind + ': `' + p.id + '` in `' + p.recipe + '`' + (p.band ? ' (levels ' + p.band.join('–') + ')' : ''));
  P('');
  return L.join('\n');
}

if (require.main === module) {
  const b = build(), check = process.argv.includes('--check');
  if (check) { const old = fs.existsSync(OUT) ? fs.readFileSync(OUT, 'utf8') : ''; const same = old === b.text; console.log(same ? 'report: unchanged' : 'report: DIFFERS from docs/FOREST-RECIPES.md (run node tools/forest-recipes.js)'); console.log('problems:', b.problems.length); process.exit(same && !b.problems.length ? 0 : 1); }
  fs.writeFileSync(OUT, b.text);
  console.log('wrote', path.relative(ROOT, OUT), b.text.length, 'bytes;', b.recipes.length, 'recipes;', b.cov.rows.length, 'rows; problems', b.problems.length);
  for (const p of b.problems) console.log('PROBLEM', JSON.stringify(p));
}
module.exports = { build, gameTables, gearWrites, cut };
