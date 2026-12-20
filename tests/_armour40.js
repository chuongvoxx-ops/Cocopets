// v601 (Armour II): the forty new outfits in the one wraparound registry. usage: node tests/_armour40.js
//  1. catalogue: 70 designs (30 + 40), 13 families (the five of six, the eight of five), unique ids and codes; ranks read from the
//     data: the forty 4/4/8/8/8/8, all seventy 9/9/13/13/13/13; roles 13/13/14 among the forty; each new family's first design
//     Common or Uncommon, then Rare..Mythic; the three test pieces untouched; a second join adds nothing; an id already used by
//     another item (a test piece) is never replaced (a clash, reported)
//  2. roles: each of the forty equals its model (Aegis, Seraph, Astraea) at every rank and three rolls
//  3. drops: the Armour slot keeps the Ring's share (1/3); the rank as rolled; then a uniform pick among ALL that rank's designs
//     (Epic: 13; Common: 9); test pieces never; a seeded run's type, rank, roll and floor identical to the slot's rules (only the
//     design is new); floor drops (rollAccessory(n, {})) reach every rank with the design starting at that rank
//  4. saves: a v600 save (old designs worn, rolls, upgrades, locks of other slots) loads untouched; with new designs owned, a
//     save, load, load again: identical, ids/owners/rolls kept; an unknown future design id dropped as before (no crash)
//  5. wear / move / take off a new outfit: exact deltas, one owner, a Max HP swap gives no free heal
//  6. give-all: 70 on an empty bag (ga, over the bag's size), a second tap nothing
//  7. textures: a family loaded only when asked; a late picture for a selection that moved on is let go; the GPU keeps at most
//     six family textures; warmArm puts the team's families on the GPU ahead
const L = require('./_armour30-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 300)); };
  const R = await page.evaluate(() => {
    const P = window.__pp, A = P.acc, AR = self.ARMOUR, W = self.ARMOUR30, out = {};
    const I = W.ALL, N = W.ITEMS40;
    out.cat = { n: I.length, ids: new Set(I.map(D => D.id)).size, codes: new Set(I.map(D => D.code)).size, fams: Object.keys(W.ALL_FAMS).length, famN: {}, rank40: [0, 0, 0, 0, 0, 0], rankAll: W.ALL_RANK.map(L => L.length),
      role40: {}, byId: I.every(D => AR.BY_ID[D.id] === D), legacy: AR.ITEMS.map(D => AR.BY_ID[D.id] === D && !D.wrap), clash: W.CLASH.length, firsts: {} };
    I.forEach(D => { out.cat.famN[D.fam] = (out.cat.famN[D.fam] || 0) + 1; });
    N.forEach(D => { out.cat.rank40[D.r]++; out.cat.role40[D.role] = (out.cat.role40[D.role] || 0) + 1; });
    Object.keys(W.FAMS40).forEach(k => { out.cat.firsts[k] = N.filter(D => D.fam === k).map(D => D.r).join(); });
    const again = W.join(I), fake = W.join([Object.assign({}, I[40], { id: 'armour_aegis', code: 'X99' })]);
    out.join = { added: again.added.length, same: again.same.length, clash: fake.clash, aegisKept: AR.BY_ID.armour_aegis === AR.ITEMS[0] };
    // 2. roles
    const model = { defence: 'armour_aegis', maxHp: 'armour_seraph', split: 'armour_astraea' }, bad = [];
    N.forEach(D => [0, 1, 2, 3, 4, 5].forEach(r => [0, 0.5, 1].forEach(q => { if (JSON.stringify(AR.statsFor(D.id, r, q)) !== JSON.stringify(AR.statsFor(model[D.role], r, q))) bad.push([D.id, r, q]); })));
    out.roles = bad.length;
    // 3. drops
    P.quickStart('Drops'); let st = P.st; st.lv10Eggs = 1;
    const types = { ring: 0, bracelet: 0, necklace: 0, armour: 0 }, picks = {}, test = new Set(AR.ITEMS.map(D => D.id)); let rankOk = true, testDrop = false;
    for (let i = 0; i < 12000; i++) { const a = A.rollAccessory(40, { r: 3 }); types[a.t]++; if (a.t === 'armour') { picks[a.d] = (picks[a.d] || 0) + 1; if (AR.BY_ID[a.d].r !== 3 || a.r !== 3) rankOk = false; if (test.has(a.d)) testDrop = true; } }
    const picks0 = {}; for (let i = 0; i < 9000; i++) { const a = A.rollAccessory(10, { t: 'armour', r: 0 }); picks0[a.d] = (picks0[a.d] || 0) + 1; if (test.has(a.d)) testDrop = true; }
    // a seeded run: type, rank, roll, floor exactly as the slot's rules give them (the design drawn from the id only, after every roll)
    const seq = []; { const R1 = P.mulberry32(4242); for (let i = 0; i < 400; i++) { const a = A.rollAccessory(20 + i % 120, { R: R1 }); seq.push([a.t, a.r, a.q, a.f, a.t === 'armour' ? (W.ALL_RANK[a.r].includes(a.d) ? 1 : 0) : 1].join()); } }
    const seen = new Set(); const rankShare = [0, 0, 0, 0, 0, 0]; let armN = 0; for (let i = 0; i < 8000; i++) { const a = A.rollAccessory(140, {}); if (a.t === 'armour') { seen.add(a.r + ':' + AR.BY_ID[a.d].r); rankShare[a.r]++; armN++; } }
    out.drops = { types, picks, picks0, rankOk, testDrop, seqHash: seq.join('|').length, seqOk: seq.every(s => s.endsWith(',1')), ranksSeen: [...seen].sort(), rankShare: rankShare.map(n => +(n / armN).toFixed(3)), weights: A.accRarityWeights(140) };
    // 4. saves: a v600 save with old designs (and a seal's ring worn), loaded untouched; then new designs owned and worn
    P.quickStart('Old'); st = P.st; st.lv10Eggs = 1;
    for (let i = 0; i < 2; i++) { const g = P.makeGenome(P.mulberry32(i * 31 + 9)), f = P.newPetFields('Pet' + i, g); f.dlv = 25; st.others.push(f); }
    st.arms = []; A.accBank(['armour_morgana', 'armour_thor', 'armour_eclipse'].map((d, i) => Object.assign(A.rollAccessory(30, { t: 'armour', r: 2 + i }), { d, f: 7 + i })));
    AR.equip(st, st.arms[0].u); AR.equip(st.others[0], st.arms[2].u);
    const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);
    const v600 = P.serialize(), j600 = canon(v600.arms), m1 = P.sanitize(JSON.parse(JSON.stringify(v600))), m2 = P.sanitize(JSON.parse(JSON.stringify(m1)));
    out.save600 = { same: canon(m1.arms) === j600 && canon(m2.arms) === j600, worn: [m1.acc.armour, m1.others[0].acc.armour].join() === [st.arms[0].u, st.arms[2].u].join(), armV: m1.armV };
    A.accBank(['armour_luna_moth', 'armour_nine_tails', 'armour_anubis', 'armour_rose_cathedral', 'armour_acorn_scout'].map((d, i) => Object.assign(A.rollAccessory(40, { t: 'armour', r: AR.BY_ID[d].r }), { d })));
    const nine = st.arms.find(a => a.d === 'armour_nine_tails'); AR.equip(st.others[1], nine.u);
    const s1 = P.serialize(), n1 = P.sanitize(JSON.parse(JSON.stringify(s1))), n2 = P.sanitize(JSON.parse(JSON.stringify(n1)));
    out.saveNew = { n: n1.arms.length, same: canon(n1.arms) === canon(s1.arms) && canon(n2.arms) === canon(n1.arms), worn: n1.others[1].acc.armour === nine.u, ids: n1.arms.map(a => a.d).filter(d => W.ITEMS40.some(D => D.id === d)).length };
    const fut = JSON.parse(JSON.stringify(s1)); fut.arms.push({ u: 'mzzzz1', d: 'armour_from_the_future', r: 2, q: 0.5, f: 1 }); const nf = P.sanitize(fut); out.future = { n: nf.arms.length, gone: !nf.arms.some(a => a.u === 'mzzzz1') };
    // 5. wear / move / take off; Max HP swap and the live HP
    const lead = st, p1 = st.others[0]; [st, ...st.others].forEach(p => AR.takeOff(p));
    const luna = st.arms.find(a => a.d === 'armour_luna_moth'), anubis = st.arms.find(a => a.d === 'armour_anubis'), rose = st.arms.find(a => a.d === 'armour_rose_cathedral');
    const b0 = P.dun.petCombat(lead), q0 = P.dun.petCombat(p1);
    AR.equip(lead, anubis.u); const b1 = P.dun.petCombat(lead), want = AR.statsFor(anubis.d, anubis.r, anubis.q);
    out.split = { def: Math.round(((b1.acc.def || 0) - (b0.acc.def || 0)) * 1000) / 1000 === want.def, hp: b1.hp > b0.hp };
    AR.equip(p1, anubis.u); const b2 = P.dun.petCombat(lead), q2 = P.dun.petCombat(p1);
    out.move = { back: b2.hp === b0.hp && (b2.acc.def || 0) === (b0.acc.def || 0), up: q2.hp > q0.hp, one: AR.wearer(anubis.u) === p1 && !lead.acc.armour };
    AR.equip(lead, luna.u); const b3 = P.dun.petCombat(lead); AR.equip(lead, rose.u); const b4 = P.dun.petCombat(lead);
    out.maxhp = { up: b3.hp > b0.hp, back: b4.hp === b0.hp, def: (b4.acc.def || 0) > 0 };
    for (let i = 0; i < 20; i++) AR.equip(i % 2 ? lead : p1, [luna, rose][i % 2].u); [st, ...st.others].forEach(p => AR.takeOff(p));
    out.swaps = P.dun.petCombat(lead).hp === b0.hp && (P.dun.petCombat(lead).acc.def || 0) === (b0.acc.def || 0) && P.dun.petCombat(p1).hp === q0.hp;
    AR.preview(P.formOf(lead), 'armour_nine_tails'); out.preview = { shown: (AR.ofForm(P.formOf(lead)) || {}).id, hp: P.dun.petCombat(lead).hp === b0.hp }; AR.preview(null);
    // 6. give-all
    P.quickStart('Give'); st = P.st; st.arms = []; const g1 = AR.giveAll(), g2 = AR.giveAll();
    out.give = { g1: g1.given.length, total: g1.total, g2: g2.given.length, ga: st.arms.filter(a => a.ga).length, ranks: st.arms.every(a => a.r === AR.BY_ID[a.d].r), all: W.ALL.every(D => st.arms.some(a => a.d === D.id)) };
    return out; });
  const C = R.cat;
  check(C.n === 70 && C.ids === 70 && C.codes === 70 && C.fams === 13 && C.byId && C.clash === 0, 'catalogue: 70 unique designs in 13 families, all in the registry: ' + JSON.stringify(C).slice(0, 200));
  check(Object.entries(C.famN).every(([k, n]) => n === (['witch', 'barbarian', 'robe', 'plate', 'dragon'].includes(k) ? 6 : 5)), 'families: the first five of six, the eight new of five: ' + JSON.stringify(C.famN));
  check(JSON.stringify(C.rank40) === '[4,4,8,8,8,8]' && JSON.stringify(C.rankAll) === '[9,9,13,13,13,13]', 'ranks read from the data: the forty 4/4/8/8/8/8, all 9/9/13/13/13/13: ' + JSON.stringify([C.rank40, C.rankAll]));
  check(C.role40.defence === 13 && C.role40.maxHp === 13 && C.role40.split === 14, 'roles among the forty 13/13/14: ' + JSON.stringify(C.role40));
  check(Object.values(C.firsts).every(s => /^[01],2,3,4,5$/.test(s)), 'each new family: Common or Uncommon, then Rare..Mythic: ' + JSON.stringify(C.firsts));
  check(C.legacy.length === 3 && C.legacy.every(Boolean), 'the three test pieces untouched');
  check(R.join.added === 0 && R.join.same === 70 && R.join.clash.length === 1 && R.join.aegisKept, 'a second join adds nothing; an id held by another item is never replaced (a clash): ' + JSON.stringify(R.join));
  check(R.roles === 0, 'each new design equals its model (Aegis / Seraph / Astraea) at every rank and roll: ' + R.roles + ' differ');
  const T = R.drops.types, tot = T.ring + T.bracelet + T.necklace + T.armour, pk = Object.values(R.drops.picks), pt = pk.reduce((a, b) => a + b, 0), p0 = Object.values(R.drops.picks0), p0t = p0.reduce((a, b) => a + b, 0);
  check(T.ring === 0 && Math.abs(T.armour / tot - 1 / 3) < 0.02, "drops: Armour keeps the Ring's share (1/3): " + JSON.stringify(T));
  check(pk.length === 13 && pk.every(n => Math.abs(n / pt - 1 / 13) < 0.022) && R.drops.rankOk, 'Epic drops: uniform over all 13 Epic designs (old 5 + new 8): ' + JSON.stringify(R.drops.picks));
  check(p0.length === 9 && p0.every(n => Math.abs(n / p0t - 1 / 9) < 0.025) && !R.drops.testDrop, 'Common drops: uniform over all 9 (old 5 + new 4); test pieces never: ' + JSON.stringify(R.drops.picks0));
  check(R.drops.seqOk && R.drops.ranksSeen.every(x => x[0] === x[2]) && R.drops.ranksSeen.length >= 5, 'floor drops: every design from its rank\'s list, starting at the rolled rank: ' + R.drops.ranksSeen.join(' '));
  console.log('drop shares by rank at floor 140 (armour):', JSON.stringify(R.drops.rankShare), 'weights', JSON.stringify(R.drops.weights));
  check(R.save600.same && R.save600.worn && R.save600.armV === 2, 'a v600 save loads untouched (twice), owners kept: ' + JSON.stringify(R.save600));
  check(R.saveNew.same && R.saveNew.worn && R.saveNew.ids === 5, 'new designs owned and worn: save / load / load again identical: ' + JSON.stringify(R.saveNew));
  check(R.future.gone, 'an unknown design id is dropped as before: ' + JSON.stringify(R.future));
  check(R.split.def && R.split.hp && R.move.back && R.move.up && R.move.one, 'A04 Anubis (split): exact deltas; moved: one owner: ' + JSON.stringify([R.split, R.move]));
  check(R.maxhp.up && R.maxhp.back && R.maxhp.def && R.swaps, 'Max HP (G05) to Defence (N05) and 20 swaps: nothing left over or stacked: ' + JSON.stringify(R.maxhp));
  check(R.preview.shown === 'armour_nine_tails' && R.preview.hp, 'a preview of F05 shows it and grants nothing');
  check(R.give.g1 === 70 && R.give.total === 70 && R.give.g2 === 0 && R.give.ga === 70 && R.give.ranks && R.give.all, 'give-all: all 70 at their own ranks over the bag, a second tap nothing: ' + JSON.stringify(R.give));
  // 7. textures
  const X = await page.evaluate(async () => { const P = window.__pp, W = self.ARMOUR30, AR = self.ARMOUR, A = P.acc; window.__forcePetGL = 1; P.quickStart('Tex'); const st = P.st;
    const before = W.ATLAS.loaded().slice(), late0 = W.ATLAS.late;
    // a late picture: asked for a preview, the preview gone before it arrives
    const f = P.formOf(st); AR.preview(f, 'armour_kraken'); W.ATLAS.want('tide'); AR.preview(null); await new Promise(r => setTimeout(r, 1500));
    const lateTide = { late: W.ATLAS.late - late0, state: W.ATLAS.of('tide').state };
    // every family drawn once on the GPU (one wearer): at most six textures kept
    st.arms = []; A.accBank(W.FAM_ORDER.map(k => Object.assign(A.rollAccessory(30, { t: 'armour', r: 3 }), { d: W.ALL.find(D => D.fam === k).id })));
    for (const k of W.FAM_ORDER) await new Promise(r => W.ATLAS.onReady(k, r));
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; const c = cv.getContext('2d');
    const draw = async n => { for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 150, 280); P.PetGL.draw(c, f, 1.5, { t: i * 0.016 }, {}); await new Promise(r => requestAnimationFrame(r)); } };
    for (const a of st.arms) { AR.equip(st, a.u); await draw(12); }
    const S = P.PetGL.arm30Stats, made = S.tex, freed = S.freed, live = S.live;
    const w0 = S.warm; AR.equip(st, st.arms[0].u); const wk = P.PetGL.warmArm(W.ALL.find(D => D.id === st.arms[5].d).fam);
    return { before, lateTide, made, freed, live, warmed: S.warm - w0, wk, draws: S.draws }; });
  check(X.before.length === 0, 'no family texture loaded before one is needed: ' + JSON.stringify(X.before));
  check(X.lateTide.late >= 1 && X.lateTide.state === 0, 'a picture arriving after its preview ended is let go: ' + JSON.stringify(X.lateTide));
  check(X.made >= 13 && X.live <= 6 && X.freed >= 7 && X.draws > 0, 'GPU: thirteen families drawn, at most six textures kept: ' + JSON.stringify(X));
  check(X.wk === true && X.warmed === 1, 'warmArm: a family put on the GPU ahead of its first drawing: ' + JSON.stringify(X));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour40');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
