// v596 AW: the Armour tab and a real Tower fight, on a phone-sized screen (390 x 844, DPR 2): the bag with drops in it, the
// try-on preview (nothing changes until Wear it), Wear it, the gallery fixture (all 30, nothing given), then the three page-1
// outfits worn into a run (battle size), a switch of pets, a few frames of the fight. usage: node tests/_armour30-ui.js
const L = require('./_armour30-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const r0 = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, W = self.ARMOUR30;
    st.arms = []; A.accBank(['armour_blackthorn', 'armour_amora', 'armour_eclipse', 'armour_morgana', 'armour_thor', 'armour_hazel', 'armour_wolf'].map((d, i) => Object.assign(A.rollAccessory(30, { t: 'armour', r: 3 }), { d, r: W.ITEMS.find(D => D.id === d).r })));
    for (const k of ['witch', 'barbarian', 'robe', 'plate', 'dragon']) await new Promise(r => W.ATLAS.onReady(k, r));
    P.acc.openAccs('armour'); await new Promise(r => setTimeout(r, 1500));
    return { tiles: document.querySelectorAll('.arm-tile').length, imgs: document.querySelectorAll('.arm-tile img.arm-ico').length, hp: P.dun.petCombat(st).hp, worn: st.acc.armour || null }; });
  check(r0.tiles === 7 && r0.imgs === 7 && !r0.worn, 'the Armour tab lists the bag with assembled thumbnails: ' + JSON.stringify(r0));
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-ui-tab.png` });
  // try on: tap Blackthorn; nothing changes until Wear it
  const r1 = await page.evaluate(async () => { const P = window.__pp, st = P.st; const u = st.arms.find(a => a.d === 'armour_blackthorn').u; document.querySelector(`.arm-tile[data-u="${u}"]`).click(); await new Promise(r => setTimeout(r, 1600));
    return { worn: st.acc.armour || null, hp: P.dun.petCombat(st).hp, shown: (self.ARMOUR.ofForm(P.formOf(st)) || {}).id, cmp: document.querySelectorAll('.ad-cmp li').length, pair: (document.querySelector('.arm-pair') || {}).textContent || '' }; });
  check(!r1.worn && r1.hp === r0.hp && r1.shown === 'armour_blackthorn' && r1.cmp >= 1 && /Briar Tiara/.test(r1.pair), 'try-on: previewed, nothing worn or changed; comparison and pairing shown: ' + JSON.stringify(r1));
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-ui-tryon.png` });
  const r2 = await page.evaluate(async () => { const P = window.__pp, st = P.st; document.querySelector('[data-go="acc-eq"]').click(); await new Promise(r => setTimeout(r, 600)); return { worn: (self.ARMOUR.itemOf(st) || {}).d, hp: P.dun.petCombat(st).hp }; });
  check(r2.worn === 'armour_blackthorn' && r2.hp > r0.hp, 'Wear it: worn, HP up once (Blackthorn is Max HP): ' + JSON.stringify(r2));
  // cancel: tap another, then switch pet: the preview ends, nothing changes
  const r3 = await page.evaluate(async () => { const P = window.__pp, st = P.st; const u = st.arms.find(a => a.d === 'armour_thor').u; document.querySelector(`.arm-tile[data-u="${u}"]`).click(); await new Promise(r => setTimeout(r, 300));
    const fern = st.others.find(p => p.name === 'Fern'); document.querySelector(`[data-go="acc-who"][data-uid="${fern.uid}"]`).click(); await new Promise(r => setTimeout(r, 400));
    return { lead: (self.ARMOUR.itemOf(st) || {}).d, leadShown: (self.ARMOUR.ofForm(P.formOf(st)) || {}).id, fern: (self.ARMOUR.itemOf(fern) || {}).d || null }; });
  check(r3.lead === 'armour_blackthorn' && r3.leadShown === 'armour_blackthorn' && !r3.fern, 'another pet picked: the preview is dropped, nothing changed: ' + JSON.stringify(r3));
  // dress the other two from the sheet
  await page.evaluate(async () => { const P = window.__pp, st = P.st, AR = self.ARMOUR; const fern = st.others.find(p => p.name === 'Fern'), viola = st.others.find(p => p.name === 'Viola');
    AR.equip(fern, st.arms.find(a => a.d === 'armour_amora').u); AR.equip(viola, st.arms.find(a => a.d === 'armour_eclipse').u); P.acc.renderAccs(); await new Promise(r => setTimeout(r, 400)); });
  // the gallery fixture: all 30, nothing given
  const r4 = await page.evaluate(async () => { const P = window.__pp, st = P.st, n = st.arms.length; self.ARMOUR30.dev(true); P.acc.renderAccs(); await new Promise(r => setTimeout(r, 900));
    const t = document.querySelectorAll('.arm-dev .arm-tile'); t[3].click(); await new Promise(r => setTimeout(r, 900));
    return { gallery: t.length, imgs: document.querySelectorAll('.arm-dev img.arm-ico').length, n2: st.arms.length === n, want: (self.ARMOUR30.ALL_IDS || self.ARMOUR30.IDS).size, shown: (self.ARMOUR.ofForm(P.formOf(P.accPet ? P.accPet() : st)) || {}).id }; });
  check(r4.gallery === r4.want && r4.n2, 'gallery: all ' + r4.want + ', nothing given: ' + JSON.stringify(r4));   // (v601: all 70 with Armour II)
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-ui-gallery.png`, fullPage: false });
  await page.evaluate(() => { self.ARMOUR30.dev(false); document.querySelector('[data-sheet-close]') && document.querySelector('[data-sheet-close]').click(); });
  // the Tower: the three wear their outfits; battle size
  await page.evaluate(() => { const P = window.__pp, st = P.st; st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
  await page.waitForTimeout(2500);
  const d0 = await page.evaluate(() => window.__pp.PetGL.arm30Stats.draws);
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-battle-0.png` });
  for (let k = 1; k <= 4; k++) { await page.evaluate(k => { const D = window.__pp.arc.game._dbg; if (D.steerTo) { const me = D.me; D.steerTo(me.x + (k % 2 ? -4 : 4), me.y + (k % 3 - 1) * 2); } }, k); await page.waitForTimeout(350); await page.screenshot({ path: `${L.ROOT}/shots/armour30-battle-${k}.png` }); }
  const d1 = await page.evaluate(() => window.__pp.PetGL.arm30Stats.draws);
  // switch to the next pet: its own outfit at once
  const sw = await page.evaluate(async () => { const D = window.__pp.arc.game._dbg; const before = window.__pp.st.name; if (D.swap) D.swap(1); else if (D.switchTo) D.switchTo(1); await new Promise(r => setTimeout(r, 900)); return { before, after: window.__pp.st.name, worn: (self.ARMOUR.itemOf(window.__pp.st) || {}).d || null }; });
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-battle-switch.png` });
  check(d1 > d0, 'the outfits are drawn in the fight: ' + (d1 - d0) + ' quads');
  console.log(JSON.stringify({ sw, draws: d1 - d0 }));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour30-ui');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
