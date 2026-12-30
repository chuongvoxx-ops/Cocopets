// v480 SY: the Armoury (forge accessories from scrap and coins) and the Science building (release a pet, keep its Strong
// and Ult on Blank / Mega Blank Cards), the two cards in the Shop, the town doors, and the save: an older save (no scrap,
// no blanks, no kept cards) loads with everything it had; kept cards and decks holding them survive a save and load.
// usage: node tests/forge-release.js     HTML=test-a.html (a build of your own)    OLDSAVE=path.json (a save made by an older build)
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path'), fs = require('fs');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  let bad = 0; const ok = (c, m, x) => { console.log((c ? 'ok   ' : 'FAIL ') + m, x === undefined ? '' : JSON.stringify(x)); if (!c) bad++; };
  await page.goto('file://' + path.resolve(__dirname, '..', process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 60000 }); await page.waitForTimeout(300);
  const oldSave = process.env.OLDSAVE ? JSON.parse(fs.readFileSync(process.env.OLDSAVE, 'utf8')) : null;

  // 1. an older save: everything it had is still there, the new counters start at zero
  const old = await page.evaluate(o => {
    const P = window.__pp; let src = o;
    if (!src) { P.quickStart('Oldie'); const st = P.st; st.coins = 4321; st.crystals = 999; st.others.push(P.newPetFields('Pal', P.summonGenome(4))); st.cards = { fireball: 2 }; st.deck.strong = 'fireball'; src = P.serialize(); delete src.scrap; delete src.blank; delete src.megaBlank; delete src.kcards; }
    const s = P.sanitize(JSON.parse(JSON.stringify(src)));
    const accsWorn = [s].concat(s.others).reduce((n, p) => n + ['ring', 'bracelet', 'necklace'].filter(t => p.acc && p.acc[t]).length, 0);
    const accsWornSrc = [src].concat(src.others || []).reduce((n, p) => n + ['ring', 'bracelet', 'necklace'].filter(t => p.acc && p.acc[t]).length, 0);
    const decks = [s].concat(s.others).map(p => JSON.stringify(p.deck)), decksSrc = [src].concat(src.others || []).map(p => JSON.stringify(Object.assign({ normal: null, strong: null, strong2: null, ult: null }, p.deck)));
    return { pets: 1 + s.others.length, petsSrc: 1 + (src.others || []).length, coins: s.coins, coinsSrc: src.coins, crystals: s.crystals, crSrc: src.crystals, pearls: s.pearls, pearlsSrc: src.pearls, stones: s.fusionStones, stonesSrc: src.fusionStones,
      accs: s.accs.length, accsSrc: (src.accs || []).length, accsWorn, accsWornSrc, cards: JSON.stringify(s.cards), cardsSrc: JSON.stringify(src.cards), decksSame: decks.every((d, i) => d === decksSrc[i]), party: JSON.stringify(s.party), partySrc: JSON.stringify(src.party),
      gems: JSON.stringify(s.gems), gemsSrc: JSON.stringify(src.gems || {}), pantry: JSON.stringify(s.pantry), pantrySrc: JSON.stringify(src.pantry || {}), scrap: s.scrap, blank: s.blank, mega: s.megaBlank, kc: s.kcards.length };
  }, oldSave);
  ok(old.pets === old.petsSrc && old.coins === old.coinsSrc && old.crystals === old.crSrc + (old.pearlsSrc || 0) /* v718: pearls became crystals */ && !old.pearls && old.stones === old.stonesSrc, `an older save keeps its pets and currencies${oldSave ? ' (' + process.env.OLDSAVE + ')' : ''}`, old);
  ok(old.accs === old.accsSrc && old.accsWorn === old.accsWornSrc && old.cards === old.cardsSrc && old.decksSame && old.gems === old.gemsSrc && old.pantry === old.pantrySrc && (old.partySrc === undefined || old.party === old.partySrc), 'its accessories (and who wears them), cards, decks, party, gems and pantry too', old);
  ok(old.scrap === 0 && old.blank === 0 && old.mega === 0 && old.kc === 0, 'the new counters start at zero');

  // 2. the Armoury: odds, rolls, paying, the bag, the forged flag
  const arm = await page.evaluate(() => {
    const P = window.__pp, A = window.Armoury; P.quickStart('Smith'); const st = P.st; st.dun.best = 40;
    const odds = A.FORGE_GRADES.map(g => A.forgeOdds(g)), sums = odds.map(o => Math.round(o.reduce((a, b) => a + b, 0) * 1000) / 1000);
    const cnt = A.FORGE_GRADES.map(g => { const c = [0, 0, 0, 0, 0, 0]; for (let i = 0; i < 20000; i++) c[A.forgeRoll(g)]++; return c.map(x => x / 200); });
    // can't pay: nothing happens
    st.scrap = 5; st.coins = 100; const bag0 = st.accs.length; A.open(); A.set('necklace', 'anvil'); A.forge(); const poor = { bag: st.accs.length - bag0, scrap: st.scrap, coins: st.coins };
    // pay and forge
    st.scrap = 500; st.coins = 50000; A.set('bracelet', 'star'); A.forge();
    const a = st.accs[st.accs.length - 1], paid = { scrap: 500 - st.scrap, coins: 50000 - st.coins, t: a.t, r: a.r, fg: a.fg, nw: a.nw, reveal: !!document.querySelector('#sheet .sy-reveal'), name: (document.querySelector('#sheet .sy-reveal-copy h3') || {}).textContent };
    // the forged flag survives a save and load
    const s2 = P.sanitize(JSON.parse(JSON.stringify(P.serialize()))), back = s2.accs.find(x => x.u === a.u);
    return { sums, odds: odds.map(o => o.map(x => Math.round(x * 10) / 10)), cnt, poor, paid, back: back && back.fg };
  });
  await page.waitForTimeout(1600);   // (the reveal's hammer)
  arm.full = await page.evaluate(() => { const P = window.__pp, A = window.Armoury, st = P.st;
    while (st.accs.length < 150) st.accs.push(P.acc.rollAccessory(1, { t: 'ring', r: 0 }));
    const sc = st.scrap, co = st.coins; A.set('ring', 'anvil'); const btn = (document.querySelector('#sheet .sy-forge-row .btn') || {}).textContent || ''; A.forge(); const full = { bag: st.accs.length, scrapSame: st.scrap === sc, coinsSame: st.coins === co, btn: /full/.test(btn) };
    // and with room again, the anvil forge works after the reveal
    st.accs.length = 0; A.set('ring', 'anvil'); A.forge(); full.after = st.accs.length; full.afterT = st.accs[0] && st.accs[0].t; full.afterR = st.accs[0] && st.accs[0].r; st.accs.length = 0; return full; });
  ok(arm.sums.every(s => Math.abs(s - 100) < 0.01), 'each forge\'s odds add up to 100%', arm.odds);
  ok(arm.cnt.every((c, gi) => c.every((p, i) => Math.abs(p - arm.odds[gi][i]) < 1.2)), 'rolled rarities match the shown odds (20000 rolls each)', arm.cnt);
  ok(arm.cnt[1][0] === 0 && arm.cnt[1][3] + arm.cnt[1][4] + arm.cnt[1][5] > arm.cnt[0][3] + arm.cnt[0][4] + arm.cnt[0][5] + 20, 'the Starfire forge never gives Common and gives far more Epic and up', arm.cnt);
  ok(arm.poor.bag === 0 && arm.poor.scrap === 5 && arm.poor.coins === 100, 'without enough scrap and coins nothing is forged or spent', arm.poor);
  ok(arm.paid.scrap === 60 && arm.paid.coins === 2500 && arm.paid.t === 'bracelet' && arm.paid.fg === 1 && arm.paid.nw === 1 && arm.paid.reveal && arm.paid.name, 'forging pays scrap and coins and puts the chosen kind in the bag, with the reveal', arm.paid);
  ok(arm.back === 1, 'a forged piece keeps its forged mark through a save and load');
  ok(arm.full.bag === 150 && arm.full.scrapSame && arm.full.coinsSame && arm.full.btn && arm.full.after === 1 && arm.full.afterT === 'ring', 'a full bag forges nothing and spends nothing; with room the forge works again', arm.full);

  // 3. salvage gives scrap
  const sal = await page.evaluate(() => { const P = window.__pp, st = P.st, A = P.acc; st.scrap = 0; const c0 = st.coins; const e = A.rollAccessory(30, { t: 'ring', r: 3 }), l1 = A.rollAccessory(5, { t: 'ring', r: 0 }), l2 = A.rollAccessory(5, { t: 'necklace', r: 1 }); A.accBank([e, l1, l2]);
    A.openAccs('ring'); A.accScrap(e.u); A.accScrap(e.u); const one = st.scrap; A.accScrapLow(); return { one, all: st.scrap, coins: st.coins - c0, left: st.accs.length }; });
  ok(sal.one === 30 && sal.all === 37 && sal.coins === 250 + 15 + 40 && sal.left === 0, 'salvaging gives coins and scrap (Epic 30, Common 2, Uncommon 5)', sal);

  // 4. Blank Cards in the Shop and at the Science building
  const shop = await page.evaluate(() => { const P = window.__pp, st = P.st; st.crystals = 800; P.shop.openShop(); const rows = document.querySelectorAll('#sheet .sy-blank-row').length;
    document.querySelector('#sheet [data-sci="buy"][data-k="blank"][data-n="1"]').click(); const a = { cr: st.crystals, blank: st.blank };
    document.querySelector('#sheet [data-sci="buy"][data-k="megaBlank"][data-n="1"]').click(); const b = { cr: st.crystals, mega: st.megaBlank };
    document.querySelector('#sheet [data-sci="buy"][data-k="megaBlank"][data-n="1"]').click(); const c = { cr: st.crystals, mega: st.megaBlank };
    return { rows, a, b, c, rowsAfter: document.querySelectorAll('#sheet .sy-blank-row').length }; });
  ok(shop.rows === 2 && shop.a.cr === 650 && shop.a.blank === 1 && shop.b.cr === 150 && shop.b.mega === 1 && shop.c.cr === 150 && shop.c.mega === 1 && shop.rowsAfter === 2, 'the Shop sells Blank Cards (150) and Mega Blank Cards (500), and refuses what you cannot afford', shop);

  // 5. releasing: the rules, the cards made, the pet gone, the cards equippable on any pet, the save
  const rel = await page.evaluate(() => {
    const P = window.__pp, S = window.Science, st = P.st;
    const mk = (n, stars) => { const f = P.newPetFields(n, P.summonGenome(stars)); f.dlv = 12; return f; };
    const a = mk('Leafy', 5), b = mk('Partner', 3), c = mk('Pocket', 3); st.others.push(a, b, c); st.party = [b.uid];
    const ring = P.acc.rollAccessory(20, { t: 'ring', r: 2 }); P.acc.accBank([ring]); a.acc = { ring: ring.u, bracelet: null, necklace: null };
    st.cards.fireball = 1; a.deck = { normal: null, strong: 'fireball', strong2: null, ult: null };
    const why = { lead: S.releaseWhyNot(st), party: S.releaseWhyNot(b), pocket: S.releaseWhyNot(a) };
    const sk = P.skillsK.petSkills(a), want = { strong: sk.strong.id, ult: sk.ult.id };
    S.open(); S.pick(a.uid); const petView = !!document.querySelector('#sheet .sy-ab') && document.querySelectorAll('#sheet .sy-ab').length === 2 && !!document.querySelector('#sheet .sy-warn');
    document.querySelector('#sheet [data-sci="ask"]').click(); const confirm = !!document.querySelector('#sheet [data-sci="release"]');
    st.blank = 1; st.megaBlank = 1; S.render();
    document.querySelector('#sheet [data-sci="release"]').click();
    const bye = !!document.querySelector('#sheet .sy-bye'), made = st.kcards.map(k => ({ id: k.id, from: k.from, stars: k.stars }));
    const gone = !st.others.some(p => p.uid === a.uid), ringBack = st.accs.some(x => x.u === ring.u) && !P.acc.accWearer(ring.u), cardKept = st.cards.fireball === 1;
    // the party pet and the lead cannot go
    const refuseParty = S.releasePet(b.uid), refuseLead = S.releasePet(st.uid);
    // equip the kept cards on another pet through the Ability cards screen
    const ks = st.kcards.find(k => P.skillsK.skillParse(k.id).slot === 'strong'), ku = st.kcards.find(k => P.skillsK.skillParse(k.id).slot === 'ult');
    const ksId = 'ks:' + ks.k, kuId = 'ku:' + ku.k;
    P.dun.openCards('strong', c.uid); const listed = !!document.querySelector(`#sheet [data-go="card-pick"][data-id="${ksId}"]`);
    document.querySelector(`#sheet [data-go="card-pick"][data-id="${ksId}"]`).click();
    P.dun.openCards('ult', c.uid); document.querySelector(`#sheet [data-go="card-pick"][data-id="${kuId}"]`).click();
    const kit = P.dun.petKit(c).kit, kitOk = { strong: kit.strong.kept === ks.k && kit.strong.name.length > 0, ult: kit.ult.kept === ku.k, deck: JSON.stringify(c.deck) };
    // a Strong card never fits an Ult slot
    const fitsWrong = (function () { c.deck.ult = ksId; const k2 = P.dun.petKit(c).kit.ult.kept; c.deck.ult = kuId; return k2 || null; })();
    // the save keeps the cards and the decks that hold them; a deck pointing at a card the house lacks is cleared
    const o = P.serialize(), s2 = P.sanitize(JSON.parse(JSON.stringify(o))), c2 = s2.others.find(p => p.uid === c.uid);
    const bad = JSON.parse(JSON.stringify(o)); bad.kcards = bad.kcards.filter(k => k.k !== ks.k); bad.kcards.push({ k: 'zz', id: 'nonsense' }, { k: 'abcd1234', id: 's:rush', from: '<b>x</b>', stars: 9 }); const s3 = P.sanitize(bad), c3 = s3.others.find(p => p.uid === c.uid);
    const rest = st.others.map(p => p.name);
    return { why, want, petView, confirm, bye, made, gone, ringBack, cardKept, blanks: [st.blank, st.megaBlank], refuseParty, refuseLead, listed, kitOk, fitsWrong, rest,
      saved: { n: s2.kcards.length, deck: JSON.stringify(c2.deck) }, bad: { n: s3.kcards.length, deck: JSON.stringify(c3.deck), odd: s3.kcards.find(k => k.k === 'abcd1234') } };
  });
  ok(rel.why.lead && rel.why.party && !rel.why.pocket, 'the pet you play and party pets cannot be released; a pocket pet can', rel.why);
  ok(rel.petView && rel.confirm, 'the release screen shows the two abilities and the warning, then a confirm step', { petView: rel.petView, confirm: rel.confirm });
  ok(rel.bye && rel.gone && rel.made.length === 2 && rel.made.some(m => m.id === rel.want.strong) && rel.made.some(m => m.id === rel.want.ult) && rel.made.every(m => m.from === 'Leafy' && m.stars === 5) && rel.blanks[0] === 0 && rel.blanks[1] === 0, 'releasing with both blanks keeps the Strong and the Ult as cards and spends the blanks; the pet is gone', rel);
  ok(rel.ringBack && rel.cardKept, 'its accessory goes back to the bag unworn; the ability card it carried stays');
  ok(rel.refuseParty === null && rel.refuseLead === null && rel.rest.includes('Partner') && rel.rest.includes('Pocket'), 'a party pet and the lead are refused', rel.rest);
  ok(rel.listed && rel.kitOk.strong && rel.kitOk.ult, 'any pet can equip the kept cards in the matching slots from Ability cards', rel.kitOk);
  ok(!rel.fitsWrong, 'a Strong card does not fit the Ult slot');
  ok(rel.saved.n === 2 && rel.saved.deck === rel.kitOk.deck, 'kept cards and the decks that hold them survive a save and load', rel.saved);
  ok(rel.bad.n === 2 && !/ks:/.test(rel.bad.deck) && /ku:/.test(rel.bad.deck) && rel.bad.odd && rel.bad.odd.from === 'bx/b' && rel.bad.odd.stars === 6, 'a broken kept card is dropped, a deck that pointed at it is cleared', rel.bad);

  // 6. without blanks the abilities are lost (and the screen says so first)
  const lose = await page.evaluate(() => { const P = window.__pp, S = window.Science, st = P.st; const f = P.newPetFields('Wanderer', P.summonGenome(3)); st.others.push(f); const n0 = st.kcards.length;
    S.open(); S.pick(f.uid); const warn = (document.querySelector('#sheet .sy-warn') || {}).textContent || ''; const buyBtns = document.querySelectorAll('#sheet .sy-ab [data-sci="buy"]').length;
    document.querySelector('#sheet [data-sci="ask"]').click(); document.querySelector('#sheet [data-sci="release"]').click();
    return { warn: /lost/.test(warn), buyBtns, kc: st.kcards.length - n0, gone: !st.others.includes(f) }; });
  ok(lose.warn && lose.buyBtns === 2 && lose.kc === 0 && lose.gone, 'with no blanks the screen warns both moves will be lost, offers to buy blanks, and keeps nothing', lose);

  // 7. the town's doors
  const openDoor = id => page.evaluate(id => { const HF = window.HubFacilities; if (!HF) return null; const p = HF.places().find(q => q.id === id); if (!p) return null; p.open(); return [p.x, p.y, p.prompt()]; }, id);
  const sheetIs = () => page.evaluate(() => ({ arm: !!document.querySelector('#sheet .sy-kinds'), sci: !!document.querySelector('#sheet .sy-banner.sci'), shown: !document.getElementById('sheetWrap') || !document.getElementById('sheetWrap').hidden }));
  const dA = await openDoor('armoury'); await page.waitForTimeout(500); const sA = await sheetIs();
  const dS = await openDoor('science'); await page.waitForTimeout(500); const sS = await sheetIs();
  ok(dA && dS, 'the town has an Armoury door and a Science building door', { dA, dS });
  ok(sA.arm && sS.sci, 'their doors open the Armoury and the Science building', { sA, sS });

  ok(errors.length === 0, 'no page errors', errors.slice(0, 5));
  await browser.close();
  console.log(bad ? `${bad} FAILED` : 'all passed');
  process.exit(bad ? 1 : 0);
})();
