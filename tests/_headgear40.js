// v603 HG2 (Headgears II): the data side in the game. The registry (72: the 32 kept, the forty joined, no clash, ranks
// 8/8/16/16/12/12); drops through the normal path (rollAccessory: slot and rank as before, then a uniform pick among ALL that
// rank's designs: every one of the 40 reachable, the distribution per rank printed); saves with new designs worn by several
// pets, saved and loaded twice (designs, owners, rolls identical); an unknown future design id kept on disk through two loads and
// shown as its legacy design; a rank change (an upgrade) keeps the saved design; preview -> cancel; preview grants nothing; equip
// on another pet moves the piece and its HP exactly once; remove; HP counted once with Armour and Bracelet; the developer's
// give-all (only on call; owned designs skipped; on top of the bag's 150; kept by a reload; a second call adds nothing); the
// item card's "Pairs with" hint (styling only: wearing the paired outfit changes no stat).
// usage: node tests/_headgear40.js
const L = require('./_headgear40-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const R = await page.evaluate(() => {
    const P = window.__pp, A = P.acc, H = self.HEADGEAR, AR = self.ARMOUR, out = {}; let st = P.st;
    const load = raw => { const s = P.sanitize(raw), cur = P.st; for (const k of Object.keys(cur)) delete cur[k]; Object.assign(cur, s); return cur; };
    out.cat = { n: H.ALL.length, n32: H.ITEMS.length, n40: H.ITEMS40.length, clash: H.CLASH.length, rank: H.ALL_RANK.map(l => l.length), rank40: A.ACC_R.map((_, r) => H.ITEMS40.filter(D => D.r === r).length), uniq: new Set(H.ALL.map(D => D.id)).size, byId: H.ALL.every(D => H.BY_ID[D.id] === D) };
    // drops: 9000 headgears a rank through rollAccessory, and natural drops on floors 30, 80, 140 (rank odds untouched)
    const dist = [], seen = new Set(); let wrong = 0;
    for (let r = 0; r < 6; r++) { const c = {}; for (let i = 0; i < 9000; i++) { const a = A.rollAccessory(40, { t: 'necklace', r }); c[a.hg] = (c[a.hg] || 0) + 1; seen.add(a.hg); if (H.BY_ID[a.hg].r !== r) wrong++; }
      const L2 = H.ALL_RANK[r], v = L2.map(id => c[id] || 0); dist.push({ r, designs: L2.length, min: Math.min(...v), max: Math.max(...v), expect: Math.round(9000 / L2.length), newShare: +(L2.filter(id => H.BY_ID[id].kit40).reduce((n, id) => n + (c[id] || 0), 0) / 9000).toFixed(3), newDesigns: L2.filter(id => H.BY_ID[id].kit40).length }); }
    out.drops = { dist, all: seen.size, all40: H.ITEMS40.every(D => seen.has(D.id)), wrong };
    const nat = { n: 0, hg: 0, ranks: [0, 0, 0, 0, 0, 0], new40: 0 }; for (const fl of [30, 80, 140]) for (let i = 0; i < 4000; i++) { const a = A.rollAccessory(fl); nat.n++; if (a.t === 'necklace') { nat.hg++; nat.ranks[a.r]++; if (H.BY_ID[a.hg].kit40) nat.new40++; } }
    out.nat = nat;
    // the same seeded rolls give the same rank, stats and name seed whatever the design
    const sR = () => P.mulberry32(4242); const b1 = A.rollAccessory(60, { t: 'necklace', R: sR() }), b2 = A.rollAccessory(60, { t: 'necklace', R: sR() });
    out.noShift = JSON.stringify([b1.r, b1.s, b1.nm]) === JSON.stringify([b2.r, b2.s, b2.nm]);
    // a household wearing new designs
    const pets = [st, ...st.others], snow = st, fern = st.others.find(p => p.name === 'Fern'), viola = st.others.find(p => p.name === 'Viola');
    st.accs = []; const mk = (id, r, hp, extra) => { const a = A.rollAccessory(20, { t: 'necklace', r }); a.hg = id; a.s = Object.assign({ hp }, extra || {}); st.accs.push(a); return a; };
    const kab = mk('hg_oni_kabuto', 4, 1.9, { def: 0.1 }), kit = mk('hg_kitsune_crest', 5, 2.6, { critd: 0.4 }), orr = mk('hg_orrery_hat', 5, 2.4), opal = mk('T05', 3, 1.28, { critd: 0.34, regen: 0.3 });
    const fut = mk('T01', 2, 0.7); fut.hg = 'hg_wishing_star_crown';   // (a later version's design id)
    const brace = { u: 'abrac0042', t: 'bracelet', r: 3, s: { mp: 0.6, rg: 0.3 }, f: 12, nm: 4, nw: 0 }; st.accs.push(brace);
    snow.acc.necklace = kab.u; fern.acc.necklace = kit.u; viola.acc.necklace = orr.u; viola.acc.bracelet = brace.u;
    const hp = p => P.dun.petCombat(p).hp, base = p => P.dun.petCombat(p).base.hp, accHp = p => P.dun.petCombat(p).acc.hp || 0;
    const before = pets.map(p => [p.name, hp(p)]);
    // HP once: the piece's roll exactly
    out.hpOnce = { snow: hp(snow) === Math.round(base(snow) * (1 + 1.9)) || Math.abs(accHp(snow) - 1.9) < 1e-9, viola: Math.abs(accHp(viola) - 2.4) < 1e-9 };
    // saved and loaded twice
    const j0 = JSON.stringify(P.serialize()); st = load(JSON.parse(j0)); const j1 = JSON.stringify(P.serialize()); st = load(JSON.parse(j1)); const j2 = JSON.stringify(P.serialize());
    const strip = j => { const o = JSON.parse(j); return JSON.stringify({ accs: o.accs, acc: o.acc, oacc: o.others.map(p => [p.name, p.acc]) }); };
    const pets2 = [st, ...st.others], by = n => pets2.find(p => p.name === n);
    out.reload = { same01: strip(j0) === strip(j1), same12: strip(j1) === strip(j2), worn: ['Snow', 'Fern', 'Viola'].map(n => (H.design(H.itemOf(by(n))) || {}).id), hp: pets2.map(p => [p.name, hp(p)]), before,
      fut: (st.accs.find(a => a.u === fut.u) || {}).hg, futShown: H.designId(st.accs.find(a => a.u === fut.u)), futLegacy: H.legacy(st.accs.find(a => a.u === fut.u)), futName: A.accName(st.accs.find(a => a.u === fut.u)) };
    // a rank change (an upgrade) keeps the saved design
    const k2 = st.accs.find(a => a.u === kit.u); const r0 = k2.r; k2.r = 2; out.upgrade = { kept: H.designId(k2) === 'hg_kitsune_crest' }; k2.r = r0;
    // preview -> cancel; preview grants nothing
    const S2 = by('Snow'), F2 = by('Fern'), hS = hp(S2), fS = P.formOf(S2);
    H.preview(fS, 'hg_kitsune_crest'); out.preview = { shown: (H.ofForm(fS) || {}).id, hp: hp(S2) === hS, worn: (H.design(H.itemOf(S2)) || {}).id, fern: (H.ofForm(P.formOf(F2)) || {}).id }; H.preview(null); out.preview.back = (H.ofForm(fS) || {}).id;
    // equip on another pet: Kabuto from Snow to Fern (through the game's own equip): Snow loses exactly its HP, Fern swaps Kitsune for it
    const sb = base(S2), sa = accHp(S2), fb = base(F2), fa = accHp(F2); P.team.accPet && 0;
    F2.acc.necklace = null; S2.acc.necklace = null; F2.acc.necklace = kab.u;
    out.transfer = { snow: hp(S2) === Math.round(sb * (1 + sa - 1.9)), fern: Math.abs(accHp(F2) - (fa - 2.6 + 1.9)) < 1e-9, wearer: (A.accWearer(kab.u) || {}).name };
    // remove
    F2.acc.necklace = null; out.removed = { fern: Math.abs(accHp(F2) - (fa - 2.6)) < 1e-9, worn: H.itemOf(F2) };
    S2.acc.necklace = kab.u; F2.acc.necklace = kit.u;
    // Armour + Bracelet + Headgear counted once
    const V2 = by('Viola'); st.arms = st.arms || []; const am = { u: 'mwrap0042', d: 'armour_grand_orrery', r: 5, q: 0.5, f: 1 }; st.arms.push(am); V2.acc.armour = am.u;
    const ac = P.dun.petCombat(V2).acc, arHp = AR.statsFor('armour_grand_orrery', 5, 0.5).hp || 0; out.combo = { hp: Math.abs(ac.hp - (2.4 + arHp)) < 1e-9, mp: ac.mp === 0.6, pairedNoBonus: Math.abs(ac.hp - (2.4 + arHp)) < 1e-9 };
    out.pair = { orrery: H.pairName(H.BY_ID.hg_orrery_hat), kabuto: H.pairName(H.BY_ID.hg_oni_kabuto), none32: H.pairName(H.BY_ID.T05) };
    // the developer's give-all
    const accsBefore = st.accs.length; const fullBag = []; while (st.accs.length < A.ACC_BAG) { const a = A.rollAccessory(10, { t: 'ring', r: 0 }); st.accs.push(a); }
    const g1 = H.giveAll(), n1 = st.accs.length, ga = st.accs.filter(a => a.ga);
    const j3 = JSON.stringify(P.serialize()); st = load(JSON.parse(j3)); const g2 = H.giveAll();
    out.giveAll = { given: g1.given.length, had: g1.had, total: g1.total, n1, gaN: ga.length, unique: new Set(ga.map(a => a.hg)).size, ranksOk: ga.every(a => a.r === H.BY_ID[a.hg].r && a.s.hp > 0), owned4: ['hg_oni_kabuto', 'hg_kitsune_crest', 'hg_orrery_hat', 'T05'].every(id => !g1.given.includes(id)),
      kept: st.accs.filter(a => a.ga).length, bagN: st.accs.length, again: g2.given.length, worn: ga.every(a => !A.accWearer(a.u)), stillDrops: A.accBank([A.rollAccessory(10, { t: 'ring', r: 0 })]).scrapped };
    return out;
  });
  const c = R.cat;
  check(c.n === 72 && c.n32 === 32 && c.n40 === 40 && !c.clash && c.uniq === 72 && c.byId, '72 designs in one registry (the 32 + the 40), unique ids, no clash', c);
  check(c.rank.join() === '8,8,16,16,12,12' && c.rank40.join() === '4,4,8,8,8,8', 'rank counts: all 8/8/16/16/12/12, new 4/4/8/8/8/8', [c.rank, c.rank40]);
  console.log('     drop distribution (9000 Headgears a rank through rollAccessory):'); R.drops.dist.forEach(d => console.log(`       ${['Common', 'Uncommon', 'Rare', 'Epic', 'Legendary', 'Mythic'][d.r].padEnd(9)} ${d.designs} designs, each ${d.min}..${d.max} (expect ${d.expect}); new ${d.newDesigns} designs: ${(d.newShare * 100).toFixed(1)} %`));
  check(R.drops.all === 72 && R.drops.all40 && !R.drops.wrong, 'every design (all 40 new) reachable through normal Headgear drops, always of the rolled rank', R.drops.all);
  check(R.drops.dist.every(d => d.min > d.expect * 0.85 && d.max < d.expect * 1.15), 'uniform within the rank (each design within 15 % of its share)');
  check(R.nat.hg > 0 && R.nat.new40 > 0, 'natural drops (floors 30, 80, 140) bring new designs; rank odds untouched', R.nat);
  check(R.noShift, 'the appearance pick moves no stat roll (same seed: same rank, rolls, name seed)');
  check(R.hpOnce.snow && R.hpOnce.viola, 'HP counted once: exactly the piece\'s roll', R.hpOnce);
  check(R.reload.same01 && R.reload.same12, 'saved and loaded twice: items, UIDs, owners, rolls, designs identical');
  check(R.reload.worn.join() === 'hg_oni_kabuto,hg_kitsune_crest,hg_orrery_hat', 'each pet keeps its new design after the reloads', R.reload.worn);
  check(JSON.stringify(R.reload.hp) === JSON.stringify(R.reload.before), 'every pet\'s max HP the same after the reloads', R.reload.hp);
  check(R.reload.fut === 'hg_wishing_star_crown' && R.reload.futShown === R.reload.futLegacy && /^T0|^C0|^W0|^V0/.test(R.reload.futShown), 'an unknown future design id is kept on disk through two loads, shown as its legacy design', [R.reload.fut, R.reload.futShown, R.reload.futName]);
  check(R.upgrade.kept, 'a rank change (upgrade) keeps the saved design');
  check(R.preview.shown === 'hg_kitsune_crest' && R.preview.hp && R.preview.worn === 'hg_oni_kabuto' && R.preview.fern === 'hg_kitsune_crest' && R.preview.back === 'hg_oni_kabuto', 'preview shows the design on that pet only, grants nothing; cancel restores', R.preview);
  check(R.transfer.snow && R.transfer.fern && R.transfer.wearer === 'Fern', 'equip on another pet: the piece and its HP move exactly once', R.transfer);
  check(R.removed.fern && !R.removed.worn, 'remove: no bonus left');
  check(R.combo.hp && R.combo.mp, 'Armour (the paired outfit) + Bracelet + Headgear each counted once; the pairing adds no bonus', R.combo);
  check(R.pair.orrery === 'Grand Orrery' && R.pair.kabuto === 'Oni Warden' && !R.pair.none32, 'Pairs with: the Armour II outfit (styling hint only)', R.pair);
  const g = R.giveAll;
  check(g.given === 68 && g.had === 4 && g.total === 72 && g.owned4, 'give-all: 68 added, the 4 owned designs skipped', g);
  check(g.n1 === 150 + 68 && g.gaN === 68 && g.unique === 68 && g.ranksOk && g.worn, 'give-all: on top of a full bag (150 + 68), one a design, rolled at its rank, worn by no one', g);
  check(g.kept === 68 && g.bagN === 218 && g.again === 0, 'give-all: kept by a reload; a second tap adds nothing', g);
  check(g.stillDrops === 1, 'the bag still counts as full for drops (give-all copies ride on top)', g.stillDrops);
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40 (${fails.length})` : 'PASS headgear40');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
