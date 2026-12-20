// v603 HG2 (Headgears II) in the game's own screens: a late family picture let go (a preview that moved on before it arrived);
// the home screen (town) with the lead wearing a new piece; a Tower fight with a team of three each wearing one (Snow: Kitsune
// Crest, Fern: Jackal Headdress, Viola: Orrery Hat: three families): the lead's piece drawn on the GPU at battle zoom, moving / jumping / dodging /
// attacking with the head, switching to the next pet (its own piece at once, no texture made by the switch: the team's families
// warmed ahead), the frame time with and without the three pieces (SwiftShader: relative). captures: shots/hg40-battle-*.png
// usage: node tests/_headgear40-battle.js
const L = require('./_headgear40-lib.js'), fs = require('fs');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true }); const shot = n => page.screenshot({ path: `${L.ROOT}/shots/hg40-battle-${n}.png` });
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  // a late picture: preview a family, move the preview on before its picture arrives: it is let go unseen
  const late = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, A = H.ATLAS40, l0 = A.late, f = P.formOf(st);
    H.preview(f, 'hg_swan_tiara'); H.ofForm(f); H.preview(f, null); H.preview(null);
    for (let i = 0; i < 40 && A.of('winter').state === 1; i++) await new Promise(r => setTimeout(r, 100));
    const s1 = A.of('winter').state; H.preview(f, 'hg_swan_tiara'); H.ofForm(f); await new Promise(r => A.onReady('winter', r)); H.preview(null);
    return { late: A.late - l0, stateAfterLate: s1, loadedLater: !!A.img('winter') }; });
  check(late.late === 1 && late.stateAfterLate === 0 && late.loadedLater, 'a family picture arriving after its preview moved on is let go (and fetched again when asked)', late);
  await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, H = self.HEADGEAR; st.accs = [];
    const put = (p, id) => { const a = A.rollAccessory(30, { t: 'necklace', r: H.BY_ID[id].r }); a.hg = id; st.accs.push(a); p.acc.necklace = a.u; };
    put(st, 'hg_kitsune_crest'); put(st.others.find(p => p.name === 'Fern'), 'hg_jackal_headdress'); put(st.others.find(p => p.name === 'Viola'), 'hg_orrery_hat');
    st.party = st.others.filter(p => ['Fern', 'Viola'].includes(p.name)).map(p => p.uid); P.closeSheet && P.closeSheet(); P.renderAll && P.renderAll(); await new Promise(r => setTimeout(r, 2500)); });
  await shot('town');
  await page.evaluate(() => { const P = window.__pp, st = P.st; st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
  await page.waitForTimeout(2500); await shot('fight-lead');
  const lead = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR, G = P.PetGL; return { name: st.name, hg: (H.ofForm(P.formOf(st)) || {}).id, draws: G.hgStats.draws, tex40: G.hgStats.tex40, live: G.hgStats.live40, warm: G.hgStats.warm }; });
  const crop = async n => { const r = await page.evaluate(() => { const cv = document.getElementById('arcCanvas'), rc = cv.getBoundingClientRect(); return { x: rc.left + rc.width / 2 - 110, y: rc.top + rc.height / 2 - 170, w: 220, h: 240 }; }); await page.screenshot({ path: `${L.ROOT}/shots/hg40-battle-act-${n}.png`, clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.w, height: r.h } }); };
  await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await crop('run'); await page.keyboard.up('ArrowRight');
  await page.keyboard.press(' '); await page.waitForTimeout(220); await crop('jump'); await page.waitForTimeout(900);
  await page.keyboard.press('Shift'); await page.waitForTimeout(120); await crop('dodge'); await page.waitForTimeout(800);
  await page.keyboard.down('f'); await page.waitForTimeout(350); await crop('attack'); await page.keyboard.up('f'); await page.waitForTimeout(600);
  const t0 = await page.evaluate(() => window.__pp.PetGL.hgStats.tex);
  await page.keyboard.press('w'); await page.waitForTimeout(1600); await shot('fight-switched');
  const sw = await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, H = self.HEADGEAR, m = D.party ? D.party[typeof D.cur === 'function' ? D.cur() : D.cur] : null, p = m ? m.p : null; return { who: p ? p.name : null, hg: p ? (H.ofForm(P.formOf(p)) || {}).id || null : null, tex: P.PetGL.hgStats.tex }; });
  await page.waitForTimeout(2500); await page.keyboard.press('w'); await page.waitForTimeout(1600); await shot('fight-switched2');
  const sw2 = await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, H = self.HEADGEAR, m = D.party ? D.party[typeof D.cur === 'function' ? D.cur() : D.cur] : null, p = m ? m.p : null; return { who: p ? p.name : null, hg: p ? (H.ofForm(P.formOf(p)) || {}).id || null : null, tex: P.PetGL.hgStats.tex }; });
  const perf = await page.evaluate(async () => { const P = window.__pp, st = P.st, G = P.PetGL, keep = [st, ...st.others].map(p => p.acc.necklace);
    const run = async ms => { const t0 = performance.now(); let n = 0, worst = 0, last = t0; while (performance.now() - t0 < ms) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; } return { ms: (performance.now() - t0) / n, worst }; };
    const W = [], O = []; for (let k = 0; k < 2; k++) { [st, ...st.others].forEach((p, i) => p.acc.necklace = keep[i]); W.push(await run(2500)); [st, ...st.others].forEach(p => p.acc.necklace = null); O.push(await run(2500)); }
    [st, ...st.others].forEach((p, i) => p.acc.necklace = keep[i]);
    const avg = L => Math.round(L.reduce((a, b) => a + b.ms, 0) / L.length * 10) / 10; return { withGear: avg(W), without: avg(O), stats: JSON.parse(JSON.stringify(G.hgStats)) }; });
  console.log('     lead', JSON.stringify(lead), 'switch', JSON.stringify([sw, sw2]), 'frame ms with/without the three pieces', JSON.stringify(perf));
  check(lead.hg === 'hg_kitsune_crest' && lead.draws > 0 && lead.tex40 >= 1, 'in the Tower: the lead wears the Kitsune Crest, drawn on the GPU', lead);
  check(sw.who && sw.who !== lead.name && sw.hg && sw2.who && sw2.who !== sw.who && sw2.hg && sw2.hg !== sw.hg, 'switching: each next pet shows its own piece at once', [sw, sw2]);
  check(sw.tex === t0 && sw2.tex === t0, 'no texture made by the switches (the team\'s three families already on the GPU)', [t0, sw.tex, sw2.tex]);
  check(perf.withGear <= perf.without * 1.2 + 2, 'frame time with the three pieces about the same as without (SwiftShader)', perf);
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await page.evaluate(() => window.__pp.closeArcade(true));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40-battle (${fails.length})` : 'PASS headgear40-battle');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
