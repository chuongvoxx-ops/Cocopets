// v592 AR2: the Armour tab's live preview on every pet of the team, GPU pet renderer forced (as an iPhone draws it): the
// whole pet in frame (crown and wings clear of the top) and the armour on the body where the pet's own breastplate is,
// never down on the feet. usage: node tests/_armour-preview.js   (shots/armour-preview-*.png)
const L = require('./_armour-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ dpr: +(process.env.DPR || 3) });
  await page.evaluate(() => { window.__forcePetGL = 1; });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  const names = await page.evaluate(() => { const st = window.__pp.st; return [st].concat(st.others || []).map(p => p.name); });
  console.log('team', names.join(', '));
  const out = [];
  for (let i = 0; i < names.length; i++) {
    await page.evaluate(i => { const P = window.__pp, st = P.st; const all = [st].concat(st.others || []); if (P.team && P.team.openTeam) P.team.openTeam(); window.__armPet = all[i]; }, i);
    await page.waitForTimeout(600);
    await page.evaluate(() => { const t = document.querySelector('.arm-slot'); if (t) t.click(); });
    await page.waitForTimeout(700);
    // pick that pet in the sheet's pet row, then preview Seraph
    await page.evaluate(i => { const b = document.querySelectorAll('.acc-pets .acc-pet'); if (b[i]) b[i].click(); }, i);
    await page.waitForTimeout(500);
    await page.evaluate(() => { const t = document.querySelector('.arm-tile[aria-label*="Seraph"]'); if (t) t.click(); });
    await page.waitForTimeout(2600);
    const el = await page.$('canvas.arm-stage');
    if (el) { await el.screenshot({ path: `${L.ROOT}/shots/armour-preview-${i}.png` }); }
    const gl = await page.evaluate(() => { try { return { pgl: !!(window.PetGL && PetGL.stats && PetGL.stats().armDraws) , st: window.PetGL && PetGL.stats ? PetGL.stats() : null }; } catch (e) { return String(e); } });
    out.push({ i, name: names[i], gl });
  }
  console.log(JSON.stringify(out)); console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
