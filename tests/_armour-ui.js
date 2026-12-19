// v591 AR: the Armour slot in Pets & Team: the team row, the Armour tab (preview, cancel, wear, swap, take off), the
// developer control; screenshots to shots/armour-ui-*.png. usage: node tests/_armour-ui.js
const L = require('./_armour-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch();
  const click = sel => page.evaluate(s => { const e = document.querySelector(s); if (!e) throw new Error('no ' + s); e.click(); }, sel);
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); };
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  // take Snow's off first, to equip it through the sheet
  await page.evaluate(() => { const st = window.__pp.st; self.ARMOUR.takeOff(st); });
  await page.evaluate(() => window.__pp.team.openTeam()); await page.waitForTimeout(1500);
  const row = await page.evaluate(() => { const t = document.querySelector('.arm-slot'); return t ? { t: t.dataset.t, txt: t.textContent, n: document.querySelectorAll('.dp-acc .aslot').length } : null; });
  check(row && row.t === 'armour' && row.n === 3, 'team row: an Armour tile in place of the Ring, three slots: ' + JSON.stringify(row));
  await page.screenshot({ path: L.ROOT + '/shots/armour-ui-team.png' });
  await click('.arm-slot'); await page.waitForTimeout(900);
  const tab = await page.evaluate(() => ({ title: document.querySelector('#sheetTitle') && document.querySelector('#sheetTitle').textContent, tabs: [...document.querySelectorAll('.ctabs .ctab small')].map(e => e.textContent), tiles: document.querySelectorAll('.arm-tile').length, stage: !!document.querySelector('.arm-stage') }));
  check(tab.tabs.join() === 'Armour,Bracelet,Headgears' /* v593 HG: the Necklace slot is Headgears */ && tab.tiles === 3 && tab.stage, 'armour tab: ' + JSON.stringify(tab));
  // preview Aegis on Snow: nothing changes until Wear it
  const before = await page.evaluate(() => { const P = window.__pp; return { hp: P.dun.petCombat(P.st).hp, armour: P.st.acc.armour || null }; });
  await click('.arm-tile[aria-label*="Aegis"]'); await page.waitForTimeout(1600);
  const prev = await page.evaluate(() => { const P = window.__pp, A = self.ARMOUR; return { hp: P.dun.petCombat(P.st).hp, armour: P.st.acc.armour || null, shown: (A.ofForm(P.st.forms[P.st.stage - 1]) || {}).id, cmp: [...document.querySelectorAll('.ad-cmp li')].map(li => li.textContent), btns: [...document.querySelectorAll('.ad-btns .btn')].map(b => b.textContent) }; });
  check(prev.hp === before.hp && prev.armour === before.armour, 'preview changes no live stats or gear');
  check(prev.shown === 'armour_aegis', 'preview shows Aegis on the pet: ' + prev.shown);
  check(prev.cmp.some(t => /Damage taken/.test(t)), 'the exact stat difference is shown: ' + JSON.stringify(prev.cmp));
  await page.screenshot({ path: L.ROOT + '/shots/armour-ui-preview.png' });
  // cancel: back to nothing worn
  await click('.ad-btns .btn:not(.primary)'); await page.waitForTimeout(300);
  const canc = await page.evaluate(() => { const P = window.__pp, A = self.ARMOUR; return { shown: (A.ofForm(P.st.forms[P.st.stage - 1]) || {}).id || null, armour: P.st.acc.armour || null }; });
  check(canc.shown === null && canc.armour === null, 'cancel restores the prior look: ' + JSON.stringify(canc));
  // wear Seraph (from Fern): a swap; Fern's slot empties
  await click('.arm-tile[aria-label*="Seraph"]'); await page.waitForTimeout(300);
  await click('.ad-btns .btn.primary'); await page.waitForTimeout(400);
  const sw = await page.evaluate(() => { const P = window.__pp, st = P.st, A = self.ARMOUR, fern = st.others.find(p => p.name === 'Fern'); return { snow: (A.itemOf(st) || {}).d, fern: (A.itemOf(fern) || {}).d || null, shown: (A.ofForm(st.forms[6]) || {}).id, fernShown: (A.ofForm(fern.forms[6]) || {}).id || null }; });
  check(sw.snow === 'armour_seraph' && sw.fern === null && sw.shown === 'armour_seraph' && sw.fernShown === null, 'swap from another pet: ' + JSON.stringify(sw));
  await page.screenshot({ path: L.ROOT + '/shots/armour-ui-worn.png' });
  // take it off
  await click('.ad-btns [data-go="acc-off"]'); await page.waitForTimeout(300);
  check(await page.evaluate(() => !self.ARMOUR.itemOf(window.__pp.st)), 'take off');
  // the developer control
  await page.evaluate(() => { window.__pp.closeSheet(); window.__pp.openDev(); }); await page.waitForTimeout(500);
  const dev = await page.evaluate(() => { const b = [...document.querySelectorAll('[data-go="dev-armrank"]')]; return { n: b.length, names: b.map(x => x.textContent) }; });
  check(dev.n === 6, 'dev: a button per accessory rank: ' + JSON.stringify(dev));
  await page.evaluate(() => document.querySelector('[data-go="dev-armrank"][data-r="5"]').scrollIntoView());
  await click('[data-go="dev-armrank"][data-r="5"]'); await page.waitForTimeout(300);
  const rk = await page.evaluate(() => window.__pp.st.arms.map(a => a.r));
  check(rk.length === 3 && rk.every(r => r === 5), 'dev: the same three pieces set to Mythic: ' + JSON.stringify(rk));
  await page.screenshot({ path: L.ROOT + '/shots/armour-ui-dev.png' });
  check(!errors.length, 'page errors: ' + errors.join(' | '));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour-ui');
  await browser.close(); process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
