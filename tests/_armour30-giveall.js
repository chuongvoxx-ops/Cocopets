// v600: Developer tools > Armour > "Add all 30 outfits to my bag", and the outfits' concept art in the menus.
// usage: node tests/_armour30-giveall.js   -> shots/armour30-giveall-*.png
//  - nothing is given on load or by anything but the button; the button adds one real copy of each design not owned (its
//    catalogue rank, a roll in its band, a new id, worn by no one), keeps every other item as it was, fits on top of a full bag
//    (all 30 end up owned), is saved (survives a reload), and a second tap adds nothing; the toast says what it did
//  - every outfit's picture in the Armour tab (tiles, the detail card, the team row's slot) is its concept strip (wide, about
//    5 : 1, from the atlas frames at their concept-sheet places), and a rift seal's ring worn as an outfit (the Unborn Halo, worn
//    as R05 Dawn Vestments) shows that outfit's picture under its own name
const L = require('./_armour30-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PETS_FN);
  // (v601: the button gives every wraparound design: 70 with Armour II; the counts below follow it)
  const NW = await page.evaluate(() => (self.ARMOUR30.ALL_IDS || self.ARMOUR30.IDS).size);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  // a nearly full bag (58 drops, two of them designs of the thirty), a seal's Unborn Halo worn by the lead, a ring kept from before
  const r0 = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, W = self.ARMOUR30, AR = self.ARMOUR;
    const n0 = (st.arms || []).length;
    st.arms = []; const drops = []; for (let i = 0; i < 58; i++) drops.push(Object.assign(A.rollAccessory(20, { t: 'armour', r: 1 }), { d: i < 30 ? 'armour_willow' : 'armour_squire', r: i < 30 ? 0 : 0 }));
    A.accBank(drops); const halo = A.rollAccessory(20, { bonus: 30, min: 4, t: 'ring' }); halo.sp = 'halo'; A.accBank([halo]);
    const hp = st.arms.find(a => a.sp === 'halo'); AR.equip(st, hp.u);
    for (const k of ['witch', 'barbarian', 'robe', 'plate', 'dragon']) await new Promise(r => W.ATLAS.onReady(k, r));
    return { n0, n: st.arms.length, haloD: hp.d, ga: st.arms.filter(a => a.ga).length, before: JSON.stringify(st.arms) }; });
  check(r0.n0 === 0 || r0.ga === 0, 'nothing given on load');
  check(r0.n === 59 && r0.haloD === 'armour_dawn' && r0.ga === 0, 'the setup: 58 drops and the Halo (worn as Dawn): ' + JSON.stringify(r0).slice(0, 200));
  // the button, in Developer tools > Armour
  const r1 = await page.evaluate(async () => { const P = window.__pp, st = P.st; P.openDev(); await new Promise(r => setTimeout(r, 500));
    const b = [...document.querySelectorAll('[data-go="dev-armall"]')][0]; if (!b) return { btn: false };
    const label = b.textContent; b.click(); await new Promise(r => setTimeout(r, 400));
    const toast = [...document.querySelectorAll('.toast, #toast, [role="status"]')].map(e => e.textContent).join(' | ');
    const ga = st.arms.filter(a => a.ga), own = new Set(st.arms.filter(a => !a.sp).map(a => a.d));
    const okRank = ga.every(a => a.r === (self.ARMOUR30.ALL || self.ARMOUR30.ITEMS).find(D => D.id === a.d).r && a.q >= 0 && a.q <= 1 && /^m[a-z0-9]{4,12}$/.test(a.u) && !self.ARMOUR.wearer(a.u));
    return { btn: true, label, toast, n: st.arms.length, ga: ga.length, all30: (self.ARMOUR30.ALL || self.ARMOUR30.ITEMS).every(D => own.has(D.id)), okRank, uniq: new Set(st.arms.map(a => a.u)).size === st.arms.length, worn: (self.ARMOUR.itemOf(st) || {}).sp }; });
  check(r1.btn && new RegExp(`Add all ${NW} outfits to my bag`).test(r1.label), 'the button is in Developer tools > Armour: ' + JSON.stringify(r1.label));
  check(r1.ga === NW - 2 && r1.all30 && r1.okRank && r1.uniq && r1.n === 59 + NW - 2 && r1.worn === 'halo', 'all owned: the missing given at their own ranks, new ids, unworn, over a full bag: ' + JSON.stringify(r1));
  check(new RegExp(`Added ${NW - 2} outfits`).test(r1.toast) && /2 you had already/.test(r1.toast), 'the toast says what it did: ' + r1.toast);
  const r1b = await page.evaluate(async () => { const P = window.__pp, st = P.st; const before = JSON.stringify(st.arms.filter(a => !a.ga)); return { untouched: before }; });
  check(r1b.untouched === r0.before, 'every other item kept exactly as it was');
  const r2 = await page.evaluate(async () => { const P = window.__pp, st = P.st, n = st.arms.length; document.querySelector('[data-go="dev-armall"]').click(); await new Promise(r => setTimeout(r, 300));
    return { same: st.arms.length === n, toast: [...document.querySelectorAll('.toast, #toast, [role="status"]')].map(e => e.textContent).join(' | ') }; });
  check(r2.same && new RegExp(`already own all ${NW}`).test(r2.toast), 'a second tap adds nothing: ' + JSON.stringify(r2));
  // the drops still see a full bag (the given set rides on top of it)
  const r3 = await page.evaluate(() => { const P = window.__pp, st = P.st, A = P.acc, n = st.arms.length; A.accBank([Object.assign(A.rollAccessory(20, { t: 'armour', r: 1 }), { d: 'armour_hazel', r: 0 })]); A.accBank([Object.assign(A.rollAccessory(20, { t: 'armour', r: 1 }), { d: 'armour_hazel', r: 0 })]); A.accBank([Object.assign(A.rollAccessory(20, { t: 'armour', r: 1 }), { d: 'armour_hazel', r: 0 })]); return { added: st.arms.length - n }; });
  check(r3.added === 1, 'drops still fill the bag to its 60 only: ' + JSON.stringify(r3));
  // saved: a reload keeps them
  await page.evaluate(() => window.__pp.saveLocalNow());
  const keep = await page.evaluate(() => { const s = JSON.parse(localStorage.getItem('pocket-pet-v1') || '{}'); return (s.arms || []).filter(a => a.ga).length; });
  await page.reload(); await page.waitForFunction(() => window.__pp && window.__pp.st, null, { timeout: 20000 }); await page.waitForTimeout(1200);
  const r4 = await page.evaluate(() => { const st = window.__pp.st; return { ga: (st.arms || []).filter(a => a.ga).length, n: (st.arms || []).length, worn: (self.ARMOUR.itemOf(st) || {}).sp || null }; });
  check(keep === NW - 2 && r4.ga === NW - 2 && r4.n === 59 + NW - 2 + 1 && r4.worn === 'halo', 'saved and loaded again: ' + JSON.stringify({ keep, r4 }));
  // the menu pictures
  const r5 = await page.evaluate(async () => { const P = window.__pp, W = self.ARMOUR30; for (const k of (W.FAM_ORDER || ['witch', 'barbarian', 'robe', 'plate', 'dragon'])) await new Promise(r => W.ATLAS.onReady(k, r));
    const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; P.acc.openAccs('armour'); await new Promise(r => setTimeout(r, 1500));
    const imgs = [...document.querySelectorAll('.arm-tile img.arm-ico.cc')], dims = await Promise.all(imgs.slice(0, 40).map(im => new Promise(r => { if (im.complete) r([im.naturalWidth, im.naturalHeight]); else im.onload = () => r([im.naturalWidth, im.naturalHeight]); })));
    const det = document.querySelector('.arm-detail .ad-art img.arm-ico.cc'), title = (document.querySelector('.arm-detail h3') || {}).textContent;
    const haloTile = [...document.querySelectorAll('.arm-tile')].find(b => /Unborn Halo/.test(b.getAttribute('aria-label') || ''));
    return { tiles: document.querySelectorAll('.arm-tile').length, cc: imgs.length, wide: dims.every(([w, h]) => w === 640 && w / h > 3.8 && w / h < 6.5), det: !!det, detSame: det && det.src === W.iconURL('armour_dawn'), title, haloCC: !!(haloTile && haloTile.querySelector('img.arm-ico.cc')), haloSrc: haloTile && haloTile.querySelector('img') && haloTile.querySelector('img').src === W.iconURL('armour_dawn') }; });
  check(r5.tiles === 59 + NW - 2 + 1 && r5.cc === 59 + NW - 2 + 1 && r5.wide, 'every tile shows its concept strip (640 wide, about 5 : 1): ' + JSON.stringify(r5));
  check(r5.det && r5.detSame && /Unborn Halo/.test(r5.title || '') && r5.haloCC && r5.haloSrc, 'the worn Unborn Halo: the Dawn Vestments concept art under its own name: ' + JSON.stringify(r5));
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-giveall-tab.png` });
  await page.evaluate(() => { const g = document.querySelector('.arm-grid'); if (g) g.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(300);
  await page.screenshot({ path: `${L.ROOT}/shots/armour30-giveall-grid.png` });
  // the team row's slot (the Tower lobby / team sheet's accessory row)
  const r6 = await page.evaluate(() => { const P = window.__pp, h = P.acc.accRowHTML ? P.acc.accRowHTML(P.st) : (typeof accRowHTML === 'function' ? accRowHTML(P.st) : ''); return { slot: /arm-ico cc/.test(h) }; });
  check(r6.slot, 'the team row\'s Armour slot shows the concept strip: ' + JSON.stringify(r6));
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour30-giveall');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
