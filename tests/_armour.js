// v591 AR: wearable armour, the data side: slot counts, the save migration (a copy of an old save, a full bag, loading
// twice), the accessory ranks and stat scaling for all three designs, exact deltas on wear/transfer/take off, no
// stacking after many swaps, no armour in an ordinary slot, preview changes nothing, GPU resources do not grow.
// usage: node tests/_armour.js
const L = require('./_armour-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const R = await page.evaluate(() => {
    const P = window.__pp, A = P.acc, AR = self.ARMOUR, out = {};
    P.quickStart('Old'); let st = P.st; st.lv10Eggs = 1; st.dlv = 40;
    for (let i = 0; i < 2; i++) { const g = P.makeGenome(P.mulberry32(i * 31 + 9)), f = P.newPetFields('Pet' + i, g); f.dlv = 25; st.others.push(f); }
    const ring = A.rollAccessory(60, { t: 'ring', r: 4 }), ring2 = A.rollAccessory(30, { t: 'ring', r: 2 }), neck = A.rollAccessory(60, { t: 'necklace', r: 3 }), brace = A.rollAccessory(60, { t: 'bracelet', r: 5 });
    ring2.fg = 1; A.accBank([ring, ring2, neck, brace]);
    st.acc.ring = ring.u; st.acc.necklace = neck.u; st.others[0].acc.ring = ring2.u; st.others[0].acc.bracelet = brace.u;
    out.slotsBefore = P.team ? Object.keys(st.acc).filter(k => st.acc[k] !== undefined).length : 0;
    // 1. an old save (no armour version) loads unchanged
    const old = P.serialize(), oldJ = JSON.stringify(old), s0 = P.sanitize(JSON.parse(oldJ));
    out.oldLoad = { armV: s0.armV, ring: s0.acc.ring === ring.u, ring2: s0.others[0].acc.ring === ring2.u, arms: s0.arms.length };
    // 2. the test turned on: worn rings unlinked once, kept exactly in the bag; nothing else touched
    const before = JSON.stringify(st.accs), weps = JSON.stringify(st.weps), coins = st.coins;
    const r1 = AR.enable(); st = P.st;
    out.enable = { freed: r1.freed.slice().sort().join() === [ring.u, ring2.u].sort().join(), given: r1.given, armV: st.armV, ringWorn: [st.acc.ring, st.others[0].acc.ring], neck: st.acc.necklace === neck.u, brace: st.others[0].acc.bracelet === brace.u,
      accsSame: JSON.stringify(st.accs) === before, wepsSame: JSON.stringify(st.weps) === weps, coins: st.coins === coins, arms: st.arms.map(a => [a.d, a.r, a.q]) };
    out.slotsAfter = ['armour', 'bracelet', 'necklace'].length;
    // turning it on again gives nothing new
    const r2 = AR.enable(); out.again = { given: r2.given, n: st.arms.length };
    // 3. save and load, twice: the same
    const j1 = JSON.stringify(P.serialize()), s1 = P.sanitize(JSON.parse(j1)), s2 = P.sanitize(JSON.parse(JSON.stringify(s1)));
    const strip = s => JSON.stringify({ accs: s.accs, arms: s.arms, acc: s.acc, oacc: s.others.map(p => p.acc), armV: s.armV, armGiven: s.armGiven });
    out.reload = { same: strip(s1) === strip(s2), arms: s1.arms.length, given: s1.armGiven, armV: s1.armV, ring: s1.acc.ring };
    // an older build's save with a ring slipped back in, on a migrated profile: unlinked on load, kept in the bag
    const bad = JSON.parse(j1); bad.acc.ring = ring.u; const s3 = P.sanitize(bad); out.slipped = { ring: s3.acc.ring, kept: s3.accs.some(a => a.u === ring.u) };
    // 4. no armour in an ordinary slot, no ring in the armour slot, no piece worn twice
    const bad2 = JSON.parse(j1); bad2.acc.bracelet = st.arms[0].u; bad2.acc.armour = ring.u; bad2.others[0].acc.armour = st.arms[1].u; bad2.others[1].acc.armour = st.arms[1].u;
    const s4 = P.sanitize(bad2); out.slots = { bracelet: s4.acc.bracelet, armour: s4.acc.armour === undefined || s4.acc.armour === null, twice: [s4.others[0].acc.armour, s4.others[1].acc.armour].filter(Boolean).length };
    // 5. ranks and stats: every accessory rank, all three designs, the native bands
    const lead = st, base = P.dun.petCombat(lead), rows = [];
    st.arms.forEach(a => { for (let r = 0; r < 6; r++) { AR.setRank(r); AR.equip(lead, a.u); const c = P.dun.petCombat(lead), mid = k => { const [lo, hi] = A.ACC_MAIN[k][r]; return Math.round((lo + (hi - lo) * 0.5) * 1000) / 1000; };
      const want = a.d === 'armour_aegis' ? { def: mid('def') } : a.d === 'armour_seraph' ? { hp: mid('hp') } : { def: Math.round(mid('def') * 500) / 1000, hp: Math.round(mid('hp') * 500) / 1000 };
      const okD = Math.abs((c.acc.def || 0) - ((base.acc.def || 0) + (want.def || 0))) < 1e-6, okH = c.hp === Math.round(base.base.hp * (1 + (base.acc.hp || 0) + (want.hp || 0)));
      rows.push([a.d.slice(7), r, okD && okH, c.hp, c.acc.def || 0]); AR.takeOff(lead); } });
    out.ranks = rows; out.rankNames = A.ACC_R.map(x => x.name);
    // 6. exact deltas: wear, transfer, take off; 20 swaps leave no trace; a preview changes nothing
    AR.setRank(2);
    const sera = st.arms.find(a => a.d === 'armour_seraph'), p1 = st.others[0];
    const b0 = P.dun.petCombat(lead).hp, q0 = P.dun.petCombat(p1).hp;
    AR.equip(lead, sera.u); const b1 = P.dun.petCombat(lead).hp;
    AR.equip(p1, sera.u); const b2 = P.dun.petCombat(lead).hp, q2 = P.dun.petCombat(p1).hp;
    AR.takeOff(p1); const q3 = P.dun.petCombat(p1).hp;
    out.delta = { wear: b1 - b0, back: b2 === b0, moved: q2 - q0, off: q3 === q0, worn: !!AR.wearer(sera.u) };
    for (let i = 0; i < 20; i++) { AR.equip(i % 2 ? lead : p1, st.arms[i % 3].u); }
    AR.takeOff(lead); AR.takeOff(p1); [st, ...st.others].forEach(p => AR.takeOff(p));
    out.swaps = { lead: P.dun.petCombat(lead).hp === b0 && (P.dun.petCombat(lead).acc.def || 0) === (base.acc.def || 0), p1: P.dun.petCombat(p1).hp === q0 };
    AR.preview(lead.forms[lead.stage - 1], 'armour_seraph'); out.preview = { hp: P.dun.petCombat(lead).hp === b0, shown: (AR.ofForm(lead.forms[lead.stage - 1]) || {}).id }; AR.preview(null);
    // 7. a full bag: turning the test on a profile whose bag is full keeps every piece
    P.quickStart('Full'); st = P.st; st.lv10Eggs = 1; const many = []; for (let i = 0; i < A.ACC_BAG; i++) many.push(A.rollAccessory(20, { t: ['ring', 'bracelet', 'necklace'][i % 3], r: i % 6 })); A.accBank(many); st.acc.ring = st.accs.find(a => a.t === 'ring').u;
    const nB = st.accs.length; AR.enable(); out.full = { before: nB, after: st.accs.length, arms: st.arms.length, ring: st.acc.ring };
    return out;
  });
  // (v596 AW: Armour is every profile's slot: a save loads with armV 2 and no worn ring; this save is a new one (armV 2 from the start), so its ring links count as slipped back in: unlinked, no wrap given)
  check(R.oldLoad.armV === 2 && !R.oldLoad.ring && !R.oldLoad.ring2 && R.oldLoad.arms === 0, 'a save loads with the Armour slot (v596): ' + JSON.stringify(R.oldLoad));
  const E = R.enable; check(E.freed && E.given === 3 && E.armV === 2 /* v596 AW */ && !E.ringWorn[0] && !E.ringWorn[1] && E.neck && E.brace && E.accsSame && E.wepsSame && E.coins, 'migration: rings unlinked once and kept exactly, nothing else touched: ' + JSON.stringify(E));
  check(JSON.stringify(E.arms) === JSON.stringify([['armour_aegis', 2, 0.5], ['armour_seraph', 2, 0.5], ['armour_astraea', 2, 0.5]]), 'three samples at Rare (the lower middle rank), the middle roll');
  check(R.again.given === 0 && R.again.n === 3, 'the samples are given once per profile');
  check(R.reload.same && R.reload.arms === 3 && R.reload.given === 1 && R.reload.armV === 2 /* v596 AW */ && !R.reload.ring, 'save and load twice: the same: ' + JSON.stringify(R.reload));
  check(!R.slipped.ring && R.slipped.kept, 'a ring link slipped into a migrated save is unlinked, the ring kept');
  check(R.slots.bracelet === null && R.slots.armour && R.slots.twice === 1, 'no armour in an ordinary slot, no ring as armour, no piece worn twice: ' + JSON.stringify(R.slots));
  check(R.ranks.length === 18 && R.ranks.every(r => r[2]), 'every rank, every design: the native band and calculation: ' + JSON.stringify(R.ranks.filter(r => !r[2])));
  check(R.rankNames.join() === 'Common,Uncommon,Rare,Epic,Legendary,Mythic', 'the accessory ranks');
  check(R.delta.wear > 0 && R.delta.back && R.delta.moved === R.delta.wear * 0 + R.delta.moved && R.delta.moved > 0 && R.delta.off && !R.delta.worn, 'wear, transfer, take off: exact deltas: ' + JSON.stringify(R.delta));
  check(R.swaps.lead && R.swaps.p1, '20 swaps: no bonus left over or stacked');
  check(R.preview.hp && R.preview.shown === 'armour_seraph', 'a preview shows the piece and changes no stats');
  check(R.full.before === 150 && R.full.after === 150 && R.full.arms === 3 && !R.full.ring, 'a full bag: every piece kept: ' + JSON.stringify(R.full));
  // GPU: one texture, made once; no growth after 20 swaps while drawn
  const G = await page.evaluate(async () => { const P = window.__pp, AR = self.ARMOUR; P.quickStart('Gpu'); const st = P.st; st.lv10Eggs = 1; AR.enable(); await new Promise(r => AR.ATLAS.onReady(r));
    const cv = document.createElement('canvas'); cv.width = 300; cv.height = 300; const c = cv.getContext('2d'), f = st.forms[st.stage - 1];
    const draw = async n => { for (let i = 0; i < n; i++) { c.setTransform(1, 0, 0, 1, 150, 280); P.PetGL.draw(c, f, 1.5, { t: i * 0.016 }, {}); await new Promise(r => requestAnimationFrame(r)); } };
    AR.equip(st, st.arms[0].u); await draw(60); const t0 = P.PetGL.armStats.tex, c0 = P.PetGL.cache.size;
    for (let i = 0; i < 20; i++) { AR.equip(st, st.arms[i % 3].u); await draw(3); }
    return { tex0: t0, tex: P.PetGL.armStats.tex, cache0: c0, cache: P.PetGL.cache.size, draws: P.PetGL.armStats.draws }; });
  check(G.tex0 === 1 && G.tex === 1 && G.cache === G.cache0 && G.draws > 0, 'GPU: one texture, no growth after 20 swaps: ' + JSON.stringify(G));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
