// v593 HG: the home room with a headgear on (GPU pet renderer forced): a plain pet in Morgana's Hat, then the lead in the Coco Crown. usage: node tests/_headgear-room.js (shots/headgear-room-*.png)
const L = require('./_headgear-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ dpr: 2, init: 'window.__forcePetGL = 1' });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  for (const [who, hg] of [['plain', 'W05'], ['lead', 'C02']]) {
    await page.evaluate(([who, hg]) => { const P = window.__pp, st = P.st; st.freeTen = 1; const a = P.acc.rollAccessory(30, { t: 'necklace', r: 3 }); a.hg = hg; P.acc.accBank([a]);
      if (who === 'plain') { const i = st.others.findIndex(p => p.name === 'Plum'); if (i >= 0) P.switchPet(i); }
      P.st.acc.necklace = a.u; try { P.closeSheet(); } catch (e) {} }, [who, hg]);
    for (let i = 0; i < 6; i++) { await page.waitForTimeout(1000); await page.evaluate(() => { try { window.__pp.closeSheet(); } catch (e) {} }); }
    await page.screenshot({ path: `${L.ROOT}/shots/headgear-room-${who}.png` });
  }
  console.log('errors', JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})();
