// v596 AW: captures for the wraparound armour. usage: node tests/_armour30-shots.js [part]   -> shots/armour30-*.png
//   close: the page-1 pets (white dragon, green angel, violet cub) + pink bat + plain baby: before (nothing worn: the gold
//          guards and plate) and K04 Blackthorn Plate, R06 Amora's Grace, D06 Eclipse Dragon, on the GPU and on the 2D rig
//   hide:  K04 on the white pet: all shown, left cap hidden, right cap hidden, both caps hidden, chest hidden
//   attack: the left arm raised step by step (the right still), then a cast lifting both: the caps follow their own arms
//   all30: every outfit on the white pet and the violet cub
const L = require('./_armour30-lib.js');
const part = process.argv[2] || 'close';
(async () => {
  const { browser, page, errors } = await L.launch();
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const grid = async (o, file) => { const url = await page.evaluate(`${L.GRID_FN}(${JSON.stringify(Object.assign({ h: 130, cellH: 215, cellW: 190, frames: 30, wait: 40 }, o))})`); await L.saveData(url, `${L.ROOT}/shots/${file}`); };
  const PAGE1 = ['-', 'armour_blackthorn', 'armour_amora', 'armour_eclipse'].map(x => x === '-' ? null : x);
  if (part === 'close') {
    for (const nm of ['Snow', 'Fern', 'Viola', 'Rosa', 'Bun']) { await grid({ names: [nm], ids: PAGE1 }, `armour30-close-${nm.toLowerCase()}.png`); await grid({ names: [nm], ids: PAGE1, gl: false }, `armour30-close2d-${nm.toLowerCase()}.png`); }
    // battle size: the same pets drawn at the Tower's size (about 34 css px tall)
    for (const nm of ['Snow', 'Fern', 'Viola']) await grid({ names: [nm], ids: PAGE1, h: 34, cellH: 60, cellW: 56 }, `armour30-small-${nm.toLowerCase()}.png`);
  }
  if (part === 'hide') {
    const states = [{}, { left: 1 }, { right: 1 }, { left: 1, right: 1 }, { chest: 1 }];
    for (const nm of ['Snow', 'Viola']) for (const [i, H] of states.entries()) { await page.evaluate(H => { const W = self.ARMOUR30; ['left', 'right', 'chest'].forEach(k => W.hide(k, !!H[k])); }, H);
      await grid({ names: [nm], ids: ['armour_blackthorn', 'armour_amora', 'armour_eclipse'] }, `armour30-hide-${nm.toLowerCase()}-${i}.png`); }
    await page.evaluate(() => ['left', 'right', 'chest'].forEach(k => self.ARMOUR30.hide(k, false)));
  }
  if (part === 'attack') {
    const steps = [0, 20, 45, 70, 95];
    for (const [i, d] of steps.entries()) await grid({ names: ['Snow'], ids: ['armour_blackthorn', 'armour_amora', 'armour_eclipse'], pose: { hopArmS: [d, 0], t: 0.5 } }, `armour30-attack-${i}.png`);
    for (const [i, c] of [0.15, 0.35, 0.6].entries()) await grid({ names: ['Snow'], ids: ['armour_blackthorn', 'armour_amora', 'armour_eclipse'], pose: { cast: c, t: 0.5 } }, `armour30-cast-${i}.png`);
    for (const [i, d] of steps.entries()) await grid({ names: ['Snow'], ids: ['armour_blackthorn'], pose: { hopArmS: [d, 0], t: 0.5 }, gl: false }, `armour30-attack2d-${i}.png`);
  }
  if (part === 'all30') {
    const ids = await page.evaluate(() => self.ARMOUR30.ITEMS.map(D => D.id));
    for (const nm of ['Snow', 'Viola', 'Bun']) for (let k = 0; k < 5; k++) await grid({ names: [nm], ids: ids.slice(k * 6, k * 6 + 6), h: 110, cellH: 180, cellW: 160 }, `armour30-all-${nm.toLowerCase()}-${k}.png`);
  }
  console.log(JSON.stringify({ part, errors: errors.slice(0, 4) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
