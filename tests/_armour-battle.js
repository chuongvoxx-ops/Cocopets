// v591 AR: the armour in a real Tower fight on a phone-sized screen (390 x 844 at DPR 2): each of the three example pets
// leads a run and wears each design in turn (a full-size capture for every pet and design, and a close crop), then a
// short movement strip; the home room first. usage: node tests/_armour-battle.js   -> shots/armour-battle-*.png
const L = require('./_armour-lib.js');
const fs = require('fs');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  await page.waitForTimeout(2500); await page.screenshot({ path: `${L.ROOT}/shots/armour-room.png` });
  const DES = ['armour_aegis', 'armour_seraph', 'armour_astraea'], log = [];
  for (const lead of ['Snow', 'Fern', 'Viola']) {
    await page.evaluate(nm => { const P = window.__pp; if (P.st.name !== nm) P.switchPet(P.st.others.findIndex(p => p.name === nm)); const st = P.st; st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); }, lead);
    await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
    await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
    for (const d of DES) {
      const r = await page.evaluate(async d => { const P = window.__pp, st = P.st, A = self.ARMOUR; A.equip(st, st.arms.find(a => a.d === d).u); await new Promise(r => setTimeout(r, 1800));
        const D = P.arc.game._dbg, cv = document.getElementById('arcCanvas'), rc = cv.getBoundingClientRect(), cam = D.cam; return { lead: st.name, d, worn: (A.itemOf(st) || {}).d, draws: P.PetGL.armStats.draws }; }, d);
      const tag = `${lead.toLowerCase()}-${d.slice(7)}`; await page.screenshot({ path: `${L.ROOT}/shots/armour-battle-${tag}.png` }); log.push(r);
    }
    if (lead === 'Viola') {   // movement: walk about, six frames
      const frames = [];
      for (let k = 0; k < 6; k++) { await page.evaluate(k => { const D = window.__pp.arc.game._dbg; if (D.steerTo) { const me = D.me; D.steerTo(me.x + (k % 2 ? -4 : 4), me.y + (k % 3 - 1) * 2); } }, k);
        await page.waitForTimeout(300); frames.push(await page.screenshot({ path: `${L.ROOT}/shots/armour-move-${k}.png` })); }
    }
    await page.evaluate(() => window.__pp.closeArcade(true)); await page.waitForTimeout(1500);
  }
  console.log(JSON.stringify({ log, errors: errors.slice(0, 4) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
