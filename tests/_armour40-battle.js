// v601 (Armour II): the new outfits in a Tower fight, against the original armour under identical conditions (the same
// household, floor and seed, the same steering): the party wearing three of the thirty (K04, R06, D06), then three of the new
// forty (F05 Nine Tails, A04 Anubis, N05 Rose Cathedral). For each: rAF frame intervals over the same stretch (median / p95 ms),
// quads drawn, textures made; the team's families on the GPU before the first switch (warmed), a switch to the next pet
// mid-fight making no new texture; captures shots/armour40-battle-<set>-*.png. usage: node tests/_armour40-battle.js
const L = require('./_armour30-lib.js');
const SETS = { old: ['armour_blackthorn', 'armour_amora', 'armour_eclipse'], new: ['armour_nine_tails', 'armour_anubis', 'armour_rose_cathedral'] };
(async () => {
  const fails = [], check = (ok, what) => { if (!ok) fails.push(what); console.log((ok ? 'ok   ' : 'FAIL ') + what.slice(0, 300)); }, res = {};
  for (const [name, ids] of Object.entries(SETS)) {
    const { browser, page, errors } = await L.launch({ init: 'window.__forcePetGL = 1' });
    const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
    await page.evaluate(async (ids) => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR; window.__forcePetGL = 1; st.arms = [];
      A.accBank(ids.map(d => Object.assign(A.rollAccessory(30, { t: 'armour', r: 4 }), { d }))); const team = [st, ...st.others.filter(p => st.party.includes(p.uid))];
      ids.forEach((d, i) => { if (team[i]) AR.equip(team[i], st.arms[i].u); });
      st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); }, ids);
    await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
    await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
    await page.waitForTimeout(2500);
    const M = await page.evaluate(async () => { const P = window.__pp, S = P.PetGL.arm30Stats, D = P.arc.game._dbg, W = self.ARMOUR30;
      const d0 = S.draws, t0 = S.tex, ts = []; let last = performance.now();
      for (let i = 0; i < 150; i++) { await new Promise(r => requestAnimationFrame(r)); const n = performance.now(); ts.push(n - last); last = n; if (i % 30 === 0 && D.steerTo) D.steerTo(D.me.x + (i % 60 ? -3 : 3), D.me.y); }
      ts.sort((a, b) => a - b);
      const fams = [...new Set([P.st, ...P.st.others].map(p => self.ARMOUR.itemOf(p)).filter(Boolean).map(a => self.ARMOUR.BY_ID[a.d].fam))];
      return { med: +ts[75].toFixed(1), p95: +ts[142].toFixed(1), quads: S.draws - d0, texBefore: t0, tex: S.tex, warm: S.warm, loaded: W.ATLAS.loaded(), fams, heap: performance.memory ? +(performance.memory.usedJSHeapSize / 1048576).toFixed(1) : null }; });
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-battle-${name}-0.png` });
    const SW = await page.evaluate(async () => { const P = window.__pp, S = P.PetGL.arm30Stats, D = P.arc.game._dbg, t0 = S.tex, d0 = S.draws, w0 = (self.ARMOUR.itemOf(P.arc.game._dbg.me && P.st) || {}).d;
      D.g.swapCd = 0; const ok = D.switchTo ? D.switchTo(1) : false; await new Promise(r => setTimeout(r, 1500)); return { ok, texMade: S.tex - t0, quads: S.draws - d0 }; });
    await page.screenshot({ path: `${L.ROOT}/shots/armour40-battle-${name}-switch.png` });
    res[name] = { M, SW, errors: errors.slice(0, 3) };
    check(M.quads > 0 && !errors.length, `${name}: the outfits drawn in the fight (${M.quads} quads), no page errors`);
    check(M.fams.every(k => M.loaded.includes(k)), `${name}: every team family loaded before any switch: ${JSON.stringify([M.fams, M.loaded])}`);
    check(SW.ok !== false && SW.texMade === 0 && SW.quads > 0, `${name}: a switch to the next pet mid-fight makes no new texture: ${JSON.stringify(SW)}`);
    await browser.close();
  }
  console.log(JSON.stringify(res));
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : 'PASS armour40-battle');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
