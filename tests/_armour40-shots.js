// v601 (Armour II): captures for the forty new outfits. usage: node tests/_armour40-shots.js [part] -> shots/armour40-*.png
//   close:  the brief's four (G05 Luna Moth, F05 Nine Tails, A04 Anubis, N05 Rose Cathedral) and nothing worn, on the white
//           dragon, green angel and violet cub: close up on the GPU and the 2D rig, and at battle size (about 34 css px)
//   hide:   the four on the white and violet pets: all shown, left cap hidden, right cap hidden, both hidden, chest hidden
//   attack: the left arm raised step by step (the right still), then a cast: each cap on its own arm
//   all40:  every new outfit on the white pet, the violet cub and a plain baby (eight families of five)
//   tab:    Accessories > Armour at phone size with all 70 owned (the concept pictures), its grid, and the gallery
const L = require('./_armour30-lib.js');
const part = process.argv[2] || 'close';
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const grid = async (o, file) => { const url = await page.evaluate(`${L.GRID_FN}(${JSON.stringify(Object.assign({ h: 130, cellH: 215, cellW: 190, frames: 30, wait: 40 }, o))})`); await L.saveData(url, `${L.ROOT}/shots/${file}`); };
  const FOUR = ['armour_luna_moth', 'armour_nine_tails', 'armour_anubis', 'armour_rose_cathedral'];
  if (part === 'close') {
    for (const nm of ['Snow', 'Fern', 'Viola']) { await grid({ names: [nm], ids: [null, ...FOUR] }, `armour40-close-${nm.toLowerCase()}.png`); await grid({ names: [nm], ids: [null, ...FOUR], gl: false }, `armour40-close2d-${nm.toLowerCase()}.png`); }
    await grid({ names: ['Snow', 'Fern', 'Viola'], ids: [null, ...FOUR], h: 34, cellH: 60, cellW: 56 }, `armour40-battle.png`);
    await grid({ names: ['Snow', 'Fern', 'Viola'], ids: [null, ...FOUR], h: 34, cellH: 60, cellW: 56, gl: false }, `armour40-battle2d.png`);
  }
  if (part === 'hide') {
    const states = [{}, { left: 1 }, { right: 1 }, { left: 1, right: 1 }, { chest: 1 }];
    for (const nm of ['Snow', 'Viola']) for (const [i, H] of states.entries()) { await page.evaluate(H => { const W = self.ARMOUR30; ['left', 'right', 'chest'].forEach(k => W.hide(k, !!H[k])); }, H);
      await grid({ names: [nm], ids: FOUR }, `armour40-hide-${nm.toLowerCase()}-${i}.png`); }
    await page.evaluate(() => ['left', 'right', 'chest'].forEach(k => self.ARMOUR30.hide(k, false)));
  }
  if (part === 'attack') {
    for (const [i, d] of [0, 30, 60, 95].entries()) await grid({ names: ['Snow'], ids: FOUR, pose: { hopArmS: [d, 0], t: 0.5 } }, `armour40-attack-${i}.png`);
    await grid({ names: ['Snow'], ids: FOUR, pose: { cast: 0.5, t: 0.5 } }, `armour40-cast.png`);
  }
  if (part === 'all40') {
    const ids = await page.evaluate(() => self.ARMOUR30.ITEMS40.map(D => D.id));
    for (const nm of ['Snow', 'Viola', 'Bun']) for (let k = 0; k < 8; k++) await grid({ names: [nm], ids: ids.slice(k * 5, k * 5 + 5), h: 110, cellH: 180, cellW: 160 }, `armour40-all-${nm.toLowerCase()}-${k}.png`);
  }
  if (part === 'tab') {
    await page.evaluate(async () => { const P = window.__pp, st = P.st, W = self.ARMOUR30, AR = self.ARMOUR; st.arms = []; AR.giveAll(); AR.equip(st, st.arms.find(a => a.d === 'armour_rose_cathedral').u);
      const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; P.acc.openAccs('armour'); for (const k of W.FAM_ORDER) await new Promise(r => W.ATLAS.onReady(k, r)); await new Promise(r => setTimeout(r, 1800)); });
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-tab.png` });
    await page.evaluate(() => { const g = document.querySelector('.arm-grid'); if (g) g.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(400);
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-tab-grid.png` });
    const t = await page.evaluate(async () => { const P = window.__pp; const b = [...document.querySelectorAll('.arm-tile')].find(x => /Nine Tails/.test(x.getAttribute('aria-label') || '')); b.click(); await new Promise(r => setTimeout(r, 900));
      const d = document.querySelector('.arm-detail'); if (d) d.scrollIntoView({ block: 'start' }); await new Promise(r => setTimeout(r, 300));
      return { tiles: document.querySelectorAll('.arm-tile').length, cc: document.querySelectorAll('.arm-tile img.arm-ico.cc').length, detail: (document.querySelector('.arm-detail .eyebrow') || {}).textContent, pair: (document.querySelector('.arm-pair') || {}).textContent }; });
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-tab-detail.png` });
    await page.evaluate(async () => { self.ARMOUR30.dev(true); window.__pp.acc.renderAccs(); await new Promise(r => setTimeout(r, 1200)); const g = document.querySelector('.arm-dev'); if (g) g.scrollIntoView({ block: 'start' }); await new Promise(r => setTimeout(r, 300)); });
    const gal = await page.evaluate(() => ({ n: document.querySelectorAll('.arm-dev .arm-tile').length, cc: document.querySelectorAll('.arm-dev img.arm-ico.cc').length, h: (document.querySelector('.hg-dev-h') || {}).textContent }));
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-gallery.png` });
    console.log(JSON.stringify({ t, gal }));
  }
  console.log(JSON.stringify({ part, errors: errors.slice(0, 4) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
