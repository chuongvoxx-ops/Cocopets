/* ---------- AF_TRIALS: the Ancient Forest's hundred challenges, what they are and what they give (docs/FOREST-TRIALS.md) ----------
   The user, 2027-01-01: "They're glowing relics/statues on the field (glowing on the map), when approached, player can manually activate it to start the challenge/puzzles. Their
   rewards are materials, gears and mainly crystals ... each of these challenges will get harder than the last."
   Ten Falling Stars, ten Crystal Wards, ten Clashing Spheres, ten Tumbling Trials, ten Riddles, fifty chests. This file has no picture and no engine in it (node runs it as the game does):
     PLACES   30t1's rows (laid on the baked ground by tools/forest/trials-make.js) as records.           STATE   what the maps and the relics show: dark, unknown, known, run, done.
     SAVE     st.af.trials = { v, done: [ids], seen: [ids], lands: a bit a district visited, tries: { id: n } }: a branch of its own; an old save has none and gets an empty one.
     PAY      pay(id): the mark, the crystals and everything beside them in ONE step of AF.tx (30k3), written to the save at once. The mark in the save is what pays once: not the ring of
              ids, which forgets. The economy's own rule (30i: nothing of the forest's gives crystals) stands for everything but this one door.
     GAMES    game(kind, make, o): 30t5, 30t6 and part B's 30t8, 30t9 register theirs at load. The stage part (30t3) runs them.
   THE REWARD of the first time only: crystals by the contract's row; materials of the land and the smith's; at 3, 6 and 9 a piece of gear, at 10 a better one. It can be played again for nothing. ---------- */
const AF_TRIALS = (() => {
  const D = AF.D, hyp = Math.hypot, cl = (v, a, b) => (v < a ? a : v > b ? b : v);
  const CRYSTALS = [300, 380, 460, 540, 620, 700, 780, 860, 930, 1000];
  const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X'];
  /* gear: what the third, sixth, ninth and tenth of a kind hold (rollAccessory's types: necklace = headgear, armour, bracelet; weapon: 03c) */
  const KINDS = {
    star: { name: 'Falling Stars', verb: 'Begin', col: '#FFD978', glow: '#FFE9A8', icon: 'star', count: 10, gear: 'headgear', how: 'Stand under each star as it lands. Let the dark shards fall.' },
    ward: { name: 'Crystal Ward', verb: 'Begin', col: '#7FEFC8', glow: '#C8FFE9', icon: 'ward', count: 10, gear: 'armour', how: 'A hundred come for the crystal. Keep it whole.' },
    dodge: { name: 'Clashing Spheres', verb: 'Begin', col: '#8FC8FF', glow: '#D2EAFF', icon: 'orb', count: 10, gear: 'bracelet', how: 'They roll at where you stand. Step away, and let them break each other.' },
    roll: { name: 'Tumbling Trial', verb: 'Begin', col: '#FFB27A', glow: '#FFE0C2', icon: 'roll', count: 10, gear: 'weapon', how: 'Your blows do nothing here. Roll into them.' },
    riddle: { name: 'Elder Riddle', verb: 'Listen', col: '#C9A6FF', glow: '#E6D6FF', icon: 'rune', count: 10, gear: 'bracelet', how: 'Three questions. A wrong answer wakes thirty beasts.' },
    chest: { name: 'Treasure Chest', verb: 'Open', col: '#FFC766', glow: '#FFE7B0', icon: 'chest', count: 50, gear: '', how: 'Guarded. Opened once.' },
  }, ORDER = ['star', 'ward', 'dodge', 'roll', 'riddle', 'chest'];
  const SEC = D.SECTOR, SW = Math.ceil(D.MW / SEC);
  const PLACES = (typeof AF_TRIAL_DATA !== 'undefined' ? AF_TRIAL_DATA : []).map(r => { const [kind, n, x, y, z, d, rad] = r, level = kind === 'chest' ? Math.ceil(n / 5) : n;
    return { id: kind + n, kind, n, level, x, y, z, d, r: rad, sector: Math.floor(y / SEC) * SW + Math.floor(x / SEC), name: KINDS[kind].name + (kind === 'chest' ? '' : ' ' + ROMAN[n]) }; });
  const BY = new Map(PLACES.map(p => [p.id, p])), OF = {}; for (const k of ORDER) OF[k] = PLACES.filter(p => p.kind === k);
  const place = id => (id && typeof id === 'object' ? id : BY.get(id)) || null;

  /* ======================= the save's branch ======================= */
  const ids = (a, max) => { const s = new Set(); if (Array.isArray(a)) for (const v of a) { if (typeof v === 'string' && BY.has(v)) s.add(v); if (s.size >= max) break; } return Array.from(s); };
  const init = () => ({ v: 1, done: [], seen: [], lands: 0, tries: {} });
  AF.save.reg('trials', { init, clean(o) { const s = init(); if (!o || typeof o !== 'object') return s; s.done = ids(o.done, 100); s.seen = ids(o.seen, 100); s.lands = (typeof o.lands === 'number' && isFinite(o.lands) ? Math.floor(o.lands) : 0) & 0x1FFE;
    if (o.tries && typeof o.tries === 'object' && !Array.isArray(o.tries)) for (const k in o.tries) if (BY.has(k) && typeof o.tries[k] === 'number' && o.tries[k] > 0) s.tries[k] = Math.min(9999, Math.floor(o.tries[k])); return s; } });
  const S = () => (typeof st !== 'undefined' && st && st.af && st.af.trials ? st.af.trials : null);
  const done = id => { const s = S(); return !!(s && s.done.includes(id)); };
  const known = d => { const s = S(); return !!(s && (s.lands >> d) & 1); };
  const visit = d => { const s = S(); if (!s || !(d >= 1 && d <= 12) || (s.lands >> d) & 1) return false; s.lands |= 1 << d; return true; };
  const see = id => { const s = S(); if (!s || !BY.has(id) || s.seen.includes(id)) return false; s.seen.push(id); return true; };
  const tried = id => { const s = S(); if (s && BY.has(id)) s.tries[id] = (s.tries[id] || 0) + 1; };
  let live = null;
  const state = id => { const p = place(id); if (!p) return 'dark'; if (live && live.run && live.run.P === p) return 'run'; const s = S(); if (!s) return 'dark'; if (s.done.includes(p.id)) return 'done'; if (s.seen.includes(p.id)) return 'known'; return (s.lands >> p.d) & 1 ? 'unknown' : 'dark'; };
  const count = kind => { const s = S(), L = OF[kind] || []; return { done: s ? L.filter(p => s.done.includes(p.id)).length : 0, all: L.length }; };

  /* ======================= what a place gives ======================= */
  /* the elements and kinds of beast of a district, the ones it has most of first (30a) */
  const LAND = {}; const land = d => { if (LAND[d]) return LAND[d]; const z = AF.district(d), a = {}, b = {}; for (const h of z.habitats) { a[h.el] = (a[h.el] || 0) + 1; b[h.sp] = (b[h.sp] || 0) + 1; } const top = o => Object.keys(o).map(Number).sort((x, y) => o[y] - o[x] || x - y); return (LAND[d] = { els: top(a).map(i => D.elements[i]), sps: top(b) }); };
  const RANK = { 3: 1, 6: 2, 9: 3, 10: 4 }, STARS = { 3: 3, 6: 4, 9: 4, 10: 5 };   /* gear: the rank a piece has at least (0 common .. 5 mythic); a weapon's stars */
  const floorN = () => { const F = live && live.X && live.X.F; return Math.max(1, (F && F.forest && F.forest.n) || (F && F.n) || 1); };
  /* the list of a place's first clearing: the same shape as part B's AF_CHEST.loot gives */
  function rewardOf(P, dice) {
    dice = dice || AF.dice((Math.random() * 2147483647) | 0); if (P.kind === 'chest') { const C = typeof AF_CHEST !== 'undefined' && AF_CHEST.loot ? AF_CHEST.loot(P, dice) : null; return C || { crystals: 100 + 10 * P.level, list: [{ coins: 200 + 40 * P.level }] }; }
    const n = P.n, L = land(P.d), out = [], k = ORDER.indexOf(P.kind), R = () => dice.next();
    out.push({ item: 'af_gem_' + L.els[(n + k) % L.els.length], n: 2 + Math.floor(n / 2) });
    if (n >= 5) out.push({ item: 'af_gem2_' + L.els[(n + k + 1) % L.els.length], n: n >= 9 ? 2 : 1 });
    out.push(P.kind === 'ward' || P.kind === 'roll' ? { item: 'af_part_' + D.species[L.sps[n % L.sps.length]].id, n: 2 + Math.floor(n / 3) } : n % 2 ? { item: 'af_stone', n: 1 + Math.floor(n / 4) } : { item: 'af_cat', n: 1 + Math.floor(n / 4) });
    if (typeof wepMatRoll === 'function') { const c = {}; for (let i = 0; i < 1 + Math.floor(n / 4); i++) wepMatRoll(floorN(), n >= 7 ? 'boss' : 'lesser', R).forEach(id => { c[id] = (c[id] || 0) + 1; }); for (const id in c) out.push({ mat: id, n: c[id] }); }
    if (RANK[n]) { const g = KINDS[P.kind].gear, rank = RANK[n];
      if (g === 'weapon' && typeof wepNew === 'function') out.push({ weapon: wepNew(wepPick(STARS[n], R), 'clear', R) });
      else if (typeof rollAccessory === 'function') out.push({ acc: rollAccessory(floorN(), { t: g === 'headgear' ? 'necklace' : g === 'armour' ? 'armour' : 'bracelet', min: rank, r: rank, R }) }); }
    return { crystals: CRYSTALS[n - 1], list: out };
  }
  const nameOf = (o, i) => { try { return o ? o() : i; } catch (e) { return i; } };
  /* one thing of the list into the save; returns its line { icon, text, n } or null (never throws: one bad entry must not cost the rest) */
  function put(s, q, tx) {
    if (!q) return null; const n = Math.max(1, Math.floor(q.n || q.coins || q.stones || 1));
    if (q.coins) { s.coins = Math.min(1e9, (s.coins || 0) + n); return { icon: 'coin', text: 'Coins', n }; }
    if (q.crystals) { s.crystals = (s.crystals || 0) + Math.floor(q.crystals); return { icon: 'crystal', text: 'Crystals', n: Math.floor(q.crystals) }; }
    if (q.mat) { if (typeof WEP_MAT !== 'undefined' && !WEP_MAT[q.mat]) return null; s.wmats = s.wmats || {}; s.wmats[q.mat] = Math.min(9999, (s.wmats[q.mat] || 0) + n); return { icon: 'mat', id: q.mat, text: nameOf(() => WEP_MAT[q.mat].name, q.mat), n }; }
    if (q.item) { const E = typeof AF_ECON !== 'undefined' ? AF_ECON : null; if (!E || !E.ITEMS[q.item]) return null; const l = [[q.item, n]], e = E.eco();
      if (E.fits(l)) E.put(q.item, n); else if (e && e.inbox.length < 24) e.inbox.push({ tx: tx + '.' + q.item.slice(3), l: E.enc(l), t: AF.clock.now() }); else E.put(q.item, n); /* (the bag is full: it waits in the inbox, 30i; that full too: as much as fits) */ return { icon: 'item', id: q.item, text: E.ITEMS[q.item].name, n }; }
    if (q.food) { s.pantry = s.pantry || {}; s.pantry[q.food] = Math.min(999, (s.pantry[q.food] || 0) + n); return { icon: 'food', id: q.food, text: nameOf(() => SNACKS[q.food].name, q.food), n }; }
    if (q.gem) { if (typeof GEMS !== 'undefined' && !GEMS[q.gem]) return null; s.gems = s.gems || {}; s.gems[q.gem] = Math.min(99, (s.gems[q.gem] || 0) + n); return { icon: 'gem', id: q.gem, text: nameOf(() => GEMS[q.gem].name, q.gem), n }; }
    if (q.stones) { s.fusionStones = Math.min(999, (s.fusionStones || 0) + n); return { icon: 'stone', text: 'Fusion Stone', n }; }
    if (q.card) { if (typeof grantCard !== 'function' || typeof CARDS === 'undefined' || !CARDS[q.card]) return null; const c = grantCard(q.card); return { icon: 'card', id: q.card, text: CARDS[q.card].name + (c.maxed ? ` \u00b7 ${c.coins} coins` : ' Card'), n: 1 }; }   /* (part B: an ability card out of a chest, 02d) */
    if (q.acc) { if (typeof accBank !== 'function') return null; accBank([q.acc]); return { icon: 'gear', acc: q.acc, r: q.acc.r | 0, text: nameOf(() => accName(q.acc), 'Gear'), n: 1 }; }
    if (q.weapon) { if (typeof wepBank !== 'function') return null; wepBank([q.weapon]); return { icon: 'gear', weapon: q.weapon, r: Math.max(0, nameOf(() => wepDef(q.weapon).s, 3) - 2), text: nameOf(() => wepName(q.weapon), 'Weapon'), n: 1 }; }
    return null; }
  /* THE ONE DOOR: at most once for a place, ever: the mark in the save and all it gives go in one step, written at once */
  function pay(id, dice) {
    const P = place(id), s0 = S(); if (!P || !s0 || !AF.tx) return { ok: false, first: false, crystals: 0, lines: [] }; if (s0.done.includes(P.id)) return { ok: false, first: false, crystals: 0, lines: [], why: 'done' };
    const W = rewardOf(P, dice), lines = [], crystals = Math.max(0, Math.floor(W.crystals || 0)), tx = 'tr.' + P.id;
    const r = AF.tx.grant(AF.tx.seen(tx) ? tx + '.' + (s0.tries[P.id] || 0) : tx, s => { const b = s.af && s.af.trials; if (!b || b.done.includes(P.id)) return false; b.done.push(P.id); if (!b.seen.includes(P.id)) b.seen.push(P.id);
      s.crystals = (s.crystals || 0) + crystals; for (const q of W.list || []) { let l = null; try { l = put(s, q, tx); } catch (e) { try { console.warn('AF_TRIALS reward', q, e); } catch (_) {} } if (l) lines.push(l); } }, true);
    if (!r.ok) return { ok: false, first: false, crystals: 0, lines: [], why: r.why };
    AF.emit('af:trial:pay', { id: P.id, crystals, lines }); try { if (typeof updateHud === 'function') updateHud(); } catch (e) {}
    return { ok: true, first: true, crystals, lines };
  }

  /* ======================= the games, registered at load ======================= */
  const GAMES = {};
  const game = (kind, make, o) => { GAMES[kind] = Object.assign({ make, arena: true, reach: 1.7 }, o || {}); };

  return { places: PLACES, place, of: k => OF[k] || [], KINDS, ORDER, CRYSTALS, ROMAN, count, state, done, known, visit, see, tried, land, rewardOf, pay, game, GAMES, save: S,
    get live() { return live; }, _live(m) { live = m; },
    /* what the maps and part B ask of the running stage */
    near: () => (live ? live.near() : null), start: id => !!(live && live.start(id)), end: (id, won, why) => { if (live) live.end(id, won, why); },
    pack: (X, made, o) => (typeof AF_FOES !== 'undefined' ? AF_FOES.pack(X, made, o) : null), hyp, cl };
})();
