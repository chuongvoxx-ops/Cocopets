// v596 AW: the thirty wraparound outfits, the data side and the fit: the catalogue (30 unique ids, six a family, five a rank,
// ten a role; the three test pieces untouched), each role against its model (Aegis, Seraph, Astraea) at the same rank and
// roll (Seraph's Rare +73% HP kept), the drops (the Ring's share, rank first, a uniform pick of the five), a full armour bag,
// the Ring-to-Armour move (rings kept exactly; one Defence wrap per worn ring at its own defence; run twice: nothing new; a
// full bag; a pet already armoured; a v591 test profile), wear / move / take off / preview / swaps with exact deltas,
// independent parts (each cap and the chest moved, resized, turned and hidden alone: the other two unchanged), GPU
// textures one a family with no growth, the breastplate left out only while worn. usage: node tests/_armour30.js
const L = require('./_armour30-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PETS_FN);
  const R = await page.evaluate(() => {
    const P = window.__pp, A = P.acc, AR = self.ARMOUR, W = self.ARMOUR30, out = {};
    // 1. the catalogue
    const I = W.ITEMS; out.cat = { n: I.length, ids: new Set(I.map(D => D.id)).size, codes: new Set(I.map(D => D.code)).size, fam: {}, rank: [0, 0, 0, 0, 0, 0], role: {} };
    I.forEach(D => { out.cat.fam[D.fam] = (out.cat.fam[D.fam] || 0) + 1; out.cat.rank[D.r]++; out.cat.role[D.role] = (out.cat.role[D.role] || 0) + 1; });
    out.cat.legacy = AR.ITEMS.map(D => [D.id, AR.BY_ID[D.id] === D, !!D.wrap]); out.cat.byId = I.every(D => AR.BY_ID[D.id] === D);
    out.cat.famRanks = Object.keys(W.FAMS).every(k => I.filter(D => D.fam === k).map(D => D.r).join() === '0,1,2,3,4,5');
    // 2. roles against their models, every rank, three rolls
    const model = { defence: 'armour_aegis', maxHp: 'armour_seraph', split: 'armour_astraea' }, bad = [];
    I.forEach(D => [0, 1, 2, 3, 4, 5].forEach(r => [0, 0.5, 1].forEach(q => { const a = AR.statsFor(D.id, r, q), b = AR.statsFor(model[D.role], r, q); if (JSON.stringify(a) !== JSON.stringify(b)) bad.push([D.id, r, q, a, b]); })));
    out.roles = { bad: bad.slice(0, 3), n: bad.length };
    out.seraph = { stats: AR.statsFor('armour_seraph', 2, 0.5), line: AR.lines({ d: 'armour_seraph', r: 2, q: 0.5 }), sakura: AR.lines({ d: 'armour_sakura', r: 2, q: 0.5 }), split: AR.statsFor('armour_wolf', 2, 0.5) };
    // 3. drops: the type left to chance; rank first, then one of that rank's five, uniformly
    P.quickStart('Drops'); let st = P.st; st.lv10Eggs = 1;
    const types = { ring: 0, bracelet: 0, necklace: 0, armour: 0 }, picks = {}, rankOk = [];
    for (let i = 0; i < 6000; i++) { const a = A.rollAccessory(40, { r: 3 }); types[a.t]++; if (a.t === 'armour') { picks[a.d] = (picks[a.d] || 0) + 1; rankOk.push(AR.BY_ID[a.d].r === 3 && a.r === 3 && a.q >= 0 && a.q <= 1); } }
    out.drops = { types, picks, rankOk: rankOk.every(Boolean), named: A.rollAccessory(40, { t: 'ring', r: 2 }).t, forged: A.rollAccessory(40, { t: 'armour', r: 2 }).t, legacyDrop: Object.keys(picks).some(d => !(W.ALL_IDS || W.IDS).has(d)), nRank: (W.ALL_RANK || W.RANK)[3].length };   // (v601: the designs of the rank are all the wraparound designs that start there: 13 at Epic)
    // floor-rolled ranks: the armour rank matches the rank rolled; every rank reachable
    const seen = new Set(); for (let i = 0; i < 4000; i++) { const a = A.rollAccessory(140, {}); if (a.t === 'armour') seen.add(a.r + ':' + AR.BY_ID[a.d].r); }
    out.drops.ranksSeen = [...seen].sort();
    // 4. banking, and a full armour bag (salvaged as any piece)
    const c0 = st.coins, s0 = st.scrap || 0, many = []; for (let i = 0; i < 64; i++) many.push(A.rollAccessory(30, { t: 'armour', r: i % 6 }));
    const got = A.accBank(many); out.bank = { kept: got.kept.length, scrapped: got.scrapped, arms: st.arms.length, coins: st.coins - c0 === got.coins, scrap: (st.scrap || 0) - s0 === got.scrap, accs: st.accs.length };
    // 5. the Ring-to-Armour move on an old save (armV 0): three pets, two wearing rings, one ring forged
    P.quickStart('Old'); st = P.st; st.lv10Eggs = 1;
    for (let i = 0; i < 2; i++) { const g = P.makeGenome(P.mulberry32(i * 31 + 9)), f = P.newPetFields('Pet' + i, g); f.dlv = 25; st.others.push(f); }
    const ring = A.rollAccessory(60, { t: 'ring', r: 4 }), ring2 = A.rollAccessory(30, { t: 'ring', r: 1 }), spare = A.rollAccessory(30, { t: 'ring', r: 5 }), neck = A.rollAccessory(60, { t: 'necklace', r: 3 });
    ring2.fg = 1; A.accBank([ring, ring2, spare, neck]); st.acc.ring = ring.u; st.acc.necklace = neck.u; st.others[0].acc.ring = ring2.u;
    const raw = P.serialize(); raw.armV = 0; delete raw.arms; const rawJ = JSON.stringify(raw);
    try { localStorage.removeItem('pocket-pet-prearm-v1'); } catch (e) {}
    const m1 = P.sanitize(JSON.parse(rawJ)), m2 = P.sanitize(JSON.parse(JSON.stringify(m1)));
    const canon = v => JSON.stringify(v, (k, x) => x && typeof x === 'object' && !Array.isArray(x) ? Object.keys(x).sort().reduce((o, kk) => (o[kk] = x[kk], o), {}) : x);   // (key order is not a change)
    const accsBefore = canon(JSON.parse(rawJ).accs.map(a => ({ u: a.u, t: a.t, r: a.r, s: a.s, f: a.f, fg: a.fg || 0, nm: a.nm })));
    const accsAfter = canon(m1.accs.map(a => ({ u: a.u, t: a.t, r: a.r, s: a.s, f: a.f, fg: a.fg || 0, nm: a.nm })));
    const w0 = m1.arms.find(a => a.u === m1.acc.armour), w1 = m1.arms.find(a => a.u === m1.others[0].acc.armour);
    const defOf = a => AR.statsFor(a.d, a.r, a.q).def;
    out.move = { armV: m1.armV, rings: [m1.acc.ring, m1.others[0].acc.ring], accsSame: accsBefore === accsAfter, arms: m1.arms.length, neck: m1.acc.necklace === neck.u,
      w0: w0 && [AR.BY_ID[w0.d].role, w0.r, Math.abs(defOf(w0) - ring.s.def) < 0.0011, w0.src === ring.u], w1: w1 && [AR.BY_ID[w1.d].role, w1.r, Math.abs(defOf(w1) - ring2.s.def) < 0.0011, w1.src === ring2.u],
      none2: !m1.others[1].acc.armour, again: canon({ a: m2.arms, acc: m2.acc.armour, o: m2.others.map(p => p.acc.armour), r: m2.accs.length }) === canon({ a: m1.arms, acc: m1.acc.armour, o: m1.others.map(p => p.acc.armour), r: m1.accs.length }),
      backup: (() => { try { const b = JSON.parse(localStorage.getItem('pocket-pet-prearm-v1')); return !!b && b.acc && b.acc.ring === ring.u; } catch (e) { return false; } })(), moved: m1.armMoved };
    // the same old save with the armour bag already full: rings unlinked and kept, nothing given, nothing lost
    const full = JSON.parse(rawJ); full.arms = []; for (let i = 0; i < 60; i++) full.arms.push({ u: 'mfull' + i.toString(36).padStart(3, '0'), d: W.ITEMS[i % 30].id, r: i % 6, q: 0.5, f: 1 });
    const mf = P.sanitize(full); out.moveFull = { arms: mf.arms.length, rings: [mf.acc.ring, mf.others[0].acc.ring], worn: [mf.acc.armour, mf.others[0].acc.armour], accs: mf.accs.length };
    // a v591 test profile (armV 1: its rings were unlinked when the test went on): nothing given
    const t1 = JSON.parse(rawJ); t1.armV = 1; t1.acc.ring = null; t1.others[0].acc.ring = null; const mt = P.sanitize(t1); out.moveTest = { armV: mt.armV, arms: mt.arms.length };
    // 5b. a rift seal's special ring (Orbital Ring, Unborn Halo) is an Armour piece now, kept whole: an old save wearing one keeps it worn
    P.quickStart('Seal'); st = P.st; st.lv10Eggs = 1;
    for (let i = 0; i < 2; i++) { const g = P.makeGenome(P.mulberry32(i * 37 + 5)), f = P.newPetFields('Sp' + i, g); f.dlv = 25; st.others.push(f); }
    const orb = Object.assign(A.rollAccessory(40, { t: 'ring', r: 4 }), { sp: 'orbit' }), halo = Object.assign(A.rollAccessory(60, { t: 'ring', r: 5 }), { sp: 'halo', fg: 1 }), plain = A.rollAccessory(30, { t: 'ring', r: 2 });
    const rawS = P.serialize(); rawS.armV = 0; delete rawS.arms; rawS.accs = [orb, halo, plain].map(a => JSON.parse(JSON.stringify(a))); rawS.acc.ring = orb.u; rawS.others[0].acc.ring = halo.u; rawS.others[1].acc.ring = plain.u;
    const sj = JSON.stringify(rawS), z1 = P.sanitize(JSON.parse(sj)), z2 = P.sanitize(JSON.parse(JSON.stringify(z1)));
    const io = z1.arms.find(a => a.u === orb.u), ih = z1.arms.find(a => a.u === halo.u);
    out.seal = { orbWorn: z1.acc.armour === orb.u, haloWorn: z1.others[0].acc.armour === halo.u, plainWrap: !!z1.others[1].acc.armour && z1.others[1].acc.armour !== plain.u, plainKept: z1.accs.some(a => a.u === plain.u),
      inAccs: z1.accs.some(a => a.u === orb.u || a.u === halo.u), arms: z1.arms.length, orb: io && [io.sp, canon(io.s) === canon(orb.s), io.nm === orb.nm, io.r, io.f, AR.BY_ID[io.d].role, AR.BY_ID[io.d].r], halo: ih && [ih.sp, canon(ih.s) === canon(halo.s), ih.fg === 1, AR.BY_ID[ih.d].r],
      again: canon({ a: z2.arms, w: [z2.acc.armour, ...z2.others.map(p => p.acc.armour)], c: z2.accs }) === canon({ a: z1.arms, w: [z1.acc.armour, ...z1.others.map(p => p.acc.armour)], c: z1.accs }) };
    // live: load it, its own bonus (every roll) counted once, its name, its effect's lookup (the Halo) through the Armour slot
    P.st.others = []; Object.assign(P.st, z1); st = P.st;
    const it = AR.itemOf(st), withO = P.dun.petCombat(st); AR.takeOff(st); const without = P.dun.petCombat(st); AR.equip(st, orb.u);
    out.sealLive = { name: AR.lines(it)[0], nm: (self.ARMOUR.itemOf(st) ? (window.__pp.acc.accName ? 1 : 1) : 0), title: (it && it.sp) === 'orbit' ? 'Orbital Ring' : '', named: AR.ITEMS && (self.ARMOUR.itemOf(st) || {}).sp, def: Math.round(((withO.acc.def || 0) - (without.acc.def || 0)) * 1000) / 1000, want: orb.s.def, crit: Math.round(((withO.acc.crit || 0) - (without.acc.crit || 0)) * 1000) / 1000, wantCrit: orb.s.crit || 0, shown: (AR.ofForm(P.formOf(st)) || {}).id === it.d, haloOn: (AR.itemOf(st.others[0]) || {}).sp };
    // a new seal grant: banked as its Armour piece, wearable, kept whole
    const g1 = Object.assign(A.rollAccessory(50, { t: 'ring', r: 4 }), { sp: 'orbit' }), gb = A.accBank([g1]), gi = st.arms.find(a => a.u === g1.u);
    P.acc.accEquip && (P.acc.openAccs && 0); AR.equip(st.others[1], g1.u);
    out.grant = { kept: gb.kept.length, inArms: !!gi, inAccs: st.accs.some(a => a.u === g1.u), sp: gi && gi.sp, s: gi && canon(gi.s) === canon(g1.s), worn: (AR.itemOf(st.others[1]) || {}).u === g1.u };
    // 6. wear, move, take off, preview, swaps: exact, no stacking; a split piece changes both
    st = P.st; const lead = st, p1 = st.others[0]; [st, ...st.others].forEach(p => AR.takeOff(p)); st.arms = [];
    A.accBank([A.rollAccessory(30, { t: 'armour', r: 3 }), A.rollAccessory(30, { t: 'armour', r: 3 })]);
    st.arms[0].d = 'armour_morgana'; st.arms[0].q = 0.5; st.arms[1].d = 'armour_tiger'; st.arms[1].q = 0.5;   // (Epic: a split and a defence piece)
    const b0 = P.dun.petCombat(lead), q0 = P.dun.petCombat(p1);
    AR.equip(lead, st.arms[0].u); const b1 = P.dun.petCombat(lead);
    out.split = { hp: b1.hp > b0.hp, def: (b1.acc.def || 0) > (b0.acc.def || 0), defD: Math.round(((b1.acc.def || 0) - (b0.acc.def || 0)) * 1000) / 1000, want: AR.statsFor('armour_morgana', 3, 0.5) };
    AR.equip(p1, st.arms[0].u); const b2 = P.dun.petCombat(lead), q2 = P.dun.petCombat(p1);
    out.moveP = { leadBack: b2.hp === b0.hp && (b2.acc.def || 0) === (b0.acc.def || 0), p1Up: q2.hp > q0.hp, wearer: AR.wearer(st.arms[0].u) === p1, leadNone: !lead.acc.armour };
    for (let i = 0; i < 20; i++) AR.equip(i % 2 ? lead : p1, st.arms[i % 2].u);
    [st, ...st.others].forEach(p => AR.takeOff(p));
    out.swaps = P.dun.petCombat(lead).hp === b0.hp && P.dun.petCombat(p1).hp === q0.hp && (P.dun.petCombat(lead).acc.def || 0) === (b0.acc.def || 0);
    AR.preview(P.formOf(lead), 'armour_eclipse'); out.preview = { hp: P.dun.petCombat(lead).hp === b0.hp, shown: (AR.ofForm(P.formOf(lead)) || {}).id, worn: !!lead.acc.armour }; AR.preview(null);
    out.afterPreview = AR.ofForm(P.formOf(lead));
    return out;
  });
  const C = R.cat;
  check(C.n === 30 && C.ids === 30 && C.codes === 30 && Object.values(C.fam).every(n => n === 6) && Object.keys(C.fam).length === 5 && C.rank.every(n => n === 5) && C.role.defence === 10 && C.role.maxHp === 10 && C.role.split === 10 && C.famRanks && C.byId, 'catalogue: 30 unique, 6 a family (one a rank), 5 a rank, 10 a role: ' + JSON.stringify(C));
  check(C.legacy.length === 3 && C.legacy.every(x => x[1] && !x[2]), 'the three test pieces untouched: ' + JSON.stringify(C.legacy));
  check(R.roles.n === 0, 'each role equals its model at the same rank and roll: ' + JSON.stringify(R.roles));
  check(R.seraph.stats.hp === 0.725 && R.seraph.line[0] === '+73% HP' && R.seraph.sakura[0] === '+73% HP' && R.seraph.split.def && R.seraph.split.hp && R.seraph.split.hp === 0.363, "Seraph's Rare +73% HP kept; a new Rare Max HP piece the same through the live tables; a split piece half of each: " + JSON.stringify(R.seraph));
  const T = R.drops.types, tot = T.ring + T.bracelet + T.necklace + T.armour, pk = Object.values(R.drops.picks), pt = pk.reduce((a, b) => a + b, 0);
  check(T.ring === 0 && Math.abs(T.armour / tot - 1 / 3) < 0.03 && Math.abs(T.bracelet / tot - 1 / 3) < 0.03, "drops: the Ring's share is Armour's: " + JSON.stringify(T));
  check(pk.length === R.drops.nRank && pk.every(n => Math.abs(n / pt - 1 / R.drops.nRank) < 0.035) && R.drops.rankOk && !R.drops.legacyDrop, 'drops: rank first, then the designs of that rank uniformly (no test piece): ' + JSON.stringify(R.drops.picks));   // (v601: was 'the five'; Armour II adds eight Epic designs to the pick)
  check(R.drops.named === 'ring' && R.drops.forged === 'armour', 'a ring asked for by name stays a ring; the Armoury asks for Armour');
  check(R.drops.ranksSeen.every(x => x[0] === x[2]) && R.drops.ranksSeen.length >= 5, 'floor-rolled drops: the design starts at the rolled rank: ' + R.drops.ranksSeen.join(' '));
  check(R.bank.kept === 60 && R.bank.scrapped === 4 && R.bank.arms === 60 && R.bank.coins && R.bank.scrap && R.bank.accs === 0, 'a full armour bag: the rest salvaged as any piece: ' + JSON.stringify(R.bank));
  const M = R.move;
  check(M.armV === 2 && !M.rings[0] && !M.rings[1] && M.accsSame && M.neck && M.arms === 2 && M.none2, 'the move: worn rings unlinked and kept exactly; one wrap each: ' + JSON.stringify(M));
  check(M.w0 && M.w0[0] === 'defence' && M.w0[1] === 4 && M.w0[2] && M.w0[3] && M.w1 && M.w1[0] === 'defence' && M.w1[1] === 1 && M.w1[2] && M.w1[3], 'the move: a Defence wrap at the ring\'s rank and defence: ' + JSON.stringify([M.w0, M.w1]));
  check(M.again && M.backup, 'the move: run again changes nothing; the save before it kept (pocket-pet-prearm-v1)');
  check(R.moveFull.arms === 60 && !R.moveFull.rings[0] && !R.moveFull.rings[1] && !R.moveFull.worn[0] && !R.moveFull.worn[1] && R.moveFull.accs === 4, 'the move with a full armour bag: nothing given, nothing lost: ' + JSON.stringify(R.moveFull));
  check(R.moveTest.armV === 2 && R.moveTest.arms === 0, 'a v591 test profile: moved, nothing given: ' + JSON.stringify(R.moveTest));
  const SE = R.seal;
  check(SE.orbWorn && SE.haloWorn && !SE.inAccs && SE.orb && SE.orb[0] === 'orbit' && SE.orb[1] && SE.orb[2] && SE.orb[3] === 4 && SE.orb[5] === 'defence' && SE.orb[6] === 4 && SE.halo && SE.halo[0] === 'halo' && SE.halo[1] && SE.halo[2] && SE.halo[3] === 5, "a seal's special ring: an Armour piece in place (same id, owner, rolls, special; a Defence wrap of its rank): " + JSON.stringify(SE));
  check(SE.plainWrap && SE.plainKept && SE.arms === 3, 'special rings give no extra wrap; a plain worn ring keeps its handling: ' + JSON.stringify(SE));
  check(SE.again, "a seal's ring: loading twice changes nothing");
  const SL = R.sealLive; check(SL.named === 'orbit' && SL.def === SL.want && SL.crit === SL.wantCrit && /damage taken/.test(SL.name) && SL.shown && SL.haloOn === 'halo', "worn after load: its own rolls counted once, its special kept (the Halo's lookup), its wrap drawn: " + JSON.stringify(SL));
  check(R.grant.kept === 1 && R.grant.inArms && !R.grant.inAccs && R.grant.sp === 'orbit' && R.grant.s && R.grant.worn, 'a new seal grant can be worn in the Armour slot: ' + JSON.stringify(R.grant));
  check(R.split.hp && R.split.def && R.split.defD === R.split.want.def, 'a split piece: both deltas, exactly its roll: ' + JSON.stringify(R.split));
  check(R.moveP.leadBack && R.moveP.p1Up && R.moveP.wearer && R.moveP.leadNone, 'moved to another pet: one owner, exact: ' + JSON.stringify(R.moveP));
  check(R.swaps, '20 swaps: no bonus left over or stacked');
  check(R.preview.hp && R.preview.shown === 'armour_eclipse' && !R.preview.worn && R.afterPreview === null, 'a preview shows the outfit, grants nothing, and ends cleanly: ' + JSON.stringify(R.preview));
  // 7. the fit on the example pets: independent parts (the kit's verify, on the game's own sockets)
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const F = await page.evaluate(() => {
    const P = window.__pp, st = P.st, W = self.ARMOUR30, AR = self.ARMOUR, out = [], near = (a, b) => Math.abs(a - b) < 1e-7;
    [st, ...st.others].forEach(p => { const f = P.formOf(p), A = W.anchor(f, 1), D = AR.BY_ID['armour_blackthorn'], Q = { yaw: 0 }, pose = W.pose(A, Q, W.poseRec()), base = W.layout(D, pose, W.buffer()).map(q => Object.assign({}, q));
      const ch = A.chest, b = base[0], r = { pet: p.name, W: +A.W.toFixed(1), chest: [ch.w, ch.h, ch.sideRoom].map(v => +v.toFixed(1)), cap: +A.L.size.toFixed(1), ok: [] };
      r.ok.push(near(b.y + b.h / 2, ch.y + ch.h / 2), b.h <= ch.sideRoom + 1e-8, b.h * D.fit.centreDepth <= ch.h + 1e-8, near(b.w, ch.w * 0.9 + ch.w * 0.1), base.every(q => q.visible));
      // move one arm: the chest and the other cap stay; then each part moved, resized, turned and hidden alone
      const one = (Q2) => W.layout(D, W.pose(A, Object.assign({ yaw: 0 }, Q2), W.poseRec()), W.buffer());
      const L1 = one({ aL: 0.9 }); r.ok.push(JSON.stringify(L1[0]) === JSON.stringify(base[0]), JSON.stringify(L1[2]) === JSON.stringify(base[2]), L1[1].x !== base[1].x || L1[1].y !== base[1].y, near(L1[1].w, base[1].w));
      const R1 = one({ aR: -0.9 }); r.ok.push(JSON.stringify(R1[0]) === JSON.stringify(base[0]), JSON.stringify(R1[1]) === JSON.stringify(base[1]));
      for (const [i, k] of [[0, 'chest'], [1, 'left'], [2, 'right']]) { const ps = W.pose(A, { yaw: 0 }, W.poseRec()); Object.assign(ps[k], { x: ps[k].x - 6, y: ps[k].y + 4, scaleX: 0.76, scaleY: 1.18, r: 0.25 }); const o2 = W.layout(D, ps, W.buffer());
        r.ok.push([0, 1, 2].every(j => j === i || JSON.stringify(o2[j]) === JSON.stringify(base[j])), near(o2[i].r, 0.25));
        const ph = W.pose(A, { yaw: 0, hideL: k === 'left', hideR: k === 'right', hideC: k === 'chest' }, W.poseRec()), o3 = W.layout(D, ph, W.buffer());
        r.ok.push(!o3[i].visible && [0, 1, 2].every(j => j === i || JSON.stringify(o3[j]) === JSON.stringify(base[j]))); }
      const both = W.layout(D, W.pose(A, { yaw: 0, hideL: true, hideR: true }, W.poseRec()), W.buffer()); r.ok.push(both[0].visible && JSON.stringify(both[0]) === JSON.stringify(base[0]) && !both[1].visible && !both[2].visible);
      // caps not sized from the chest; the shoulder size the same for every design's own frame ratio
      const ext = q => Math.max(q.w, q.h); r.ok.push(Math.abs(ext(base[1]) - A.L.size * D.fit.shoulderScale) < 1e-6);
      // transformed: the form an Anima or a transformation draws is not the pet's: no armour on it
      const f2 = JSON.parse(JSON.stringify(f)); r.anima = AR.ofForm(f2);
      r.pass = r.ok.every(Boolean); out.push(r); });
    return out; });
  F.forEach(r => check(r.pass && r.anima === null, `fit and independent parts on ${r.pet}: ` + JSON.stringify(r)));
  // 8. GPU: one texture a family, made once; no growth after 20 swaps; the breastplate left out only while worn
  const G = await page.evaluate(async () => { const P = window.__pp, st = P.st, AR = self.ARMOUR, W = self.ARMOUR30, A = P.acc; window.__forcePetGL = 1;
    st.arms = []; A.accBank(['armour_morgana', 'armour_thor', 'armour_amora', 'armour_blackthorn', 'armour_eclipse', 'armour_hazel'].map(d => Object.assign(A.rollAccessory(30, { t: 'armour', r: 3 }), { d })));
    for (const k of ['witch', 'barbarian', 'robe', 'plate', 'dragon']) await new Promise(r => W.ATLAS.onReady(k, r));
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; const c = cv.getContext('2d'), f = P.formOf(st);
    const draw = async n => { for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 150, 280); P.PetGL.draw(c, f, 1.5, { t: i * 0.016 }, {}); await new Promise(r => requestAnimationFrame(r)); } };
    for (const a of st.arms) { AR.equip(st, a.u); await draw(20); }
    const t0 = P.PetGL.arm30Stats.tex, c0 = P.PetGL.cache.size;
    for (let i = 0; i < 20; i++) { AR.equip(st, st.arms[i % 6].u); await draw(3); }
    const stripped = [...P.PetGL.cache.values()].some(E => E.form && E.form.x && f.x && f.x.armor && E.form.x.armor === false);
    AR.takeOff(st); await draw(10); const keys = [...P.PetGL.cache.values()].filter(E => E.ready).map(E => E.form === f);
    return { tex0: t0, tex: P.PetGL.arm30Stats.tex, cache0: c0, cache: P.PetGL.cache.size, draws: P.PetGL.arm30Stats.draws, armor: !!(f.x && f.x.armor), stripped, plainBack: keys.some(Boolean) }; });
  check(G.tex0 === 5 && G.tex === 5 && G.cache === G.cache0 && G.draws > 0 && (!G.armor || (G.stripped && G.plainBack)), 'GPU: one texture a family (5), no growth after 20 swaps; breastplate left out only while worn: ' + JSON.stringify(G));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(JSON.stringify(F.map(r => [r.pet, r.W, r.chest, r.cap])));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour30');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
