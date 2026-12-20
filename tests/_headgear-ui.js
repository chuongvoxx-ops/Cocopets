// v593 HG: the Accessories screen and a real Tower fight with headgears, on a phone-sized screen (390 x 844, DPR 2), GPU
// pet renderer forced (as an iPhone draws it): the slot row (ARMOUR · BRACELET · HEADGEARS, and RING · BRACELET · HEADGEARS
// on a profile without armour), the tabs, the help copy, the try-on flow (preview, cancel, switching pets, closing, wear,
// from another pet, take off) changing nothing until Wear it, the preview framing (the tips inside, ~8 % clear), the
// development gallery (all 32, nothing given), a narrow 320 px phone, then a fight: the lead's headgear on its head,
// switching to the next pet shows that pet's own piece; a frame-cost comparison with and without the gear; texture count
// steady after many swaps.
// usage: node tests/_headgear-ui.js [path/to/test.html] [tag]   (shots/headgear-ui-*.png; with a baseline build as the
//        first argument and tag 'before', only the Necklace-era captures are taken, for before/after)
const L = require('./_headgear-lib.js');
const fs = require('fs');
const html = process.argv[2] || 'test.html', tag = process.argv[3] || 'after', BEFORE = tag === 'before';
(async () => {
  const { browser, page, errors } = await L.launch({ html: require('path').relative(L.ROOT, require('path').resolve(html)), viewport: { width: 390, height: 844 }, dpr: 2, init: 'window.__forcePetGL = 1' });
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true });
  const shot = async (n, el) => { const p = `${L.ROOT}/shots/headgear-ui-${tag}-${n}.png`; if (el) { const h = await page.$(el); if (h) await h.screenshot({ path: p }); } else await page.screenshot({ path: p }); };
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  // (the baseline build has no HEADGEAR: its own household, the same pets, the same rolls)
  await page.evaluate(`(${L.SETUP_FN.replace("await new Promise(res => self.HEADGEAR.ATLAS.onReady(res));", "if (self.HEADGEAR) await new Promise(res => self.HEADGEAR.ATLAS.onReady(res));")})(${JSON.stringify(seeds)})`);
  // the brief's pieces: Petalpip's Opal (Epic, floor 10, +128% HP, +34% crit damage, +30% MP per hit) with the Astraea armour and
  // a +60% MP Bracelet; Cloveslet's +184% HP piece (the Coco Crown in this fixture), Petallet's +141% HP (the Briar Tiara); spares
  await page.evaluate(() => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR;
    const by = n => [st, ...st.others].find(p => p.name === n);
    const mk = (u, r, s, f, nm, hg) => Object.assign({ u, t: 'necklace', r, s, f, nm, nw: 0 }, self.HEADGEAR && hg ? { hg } : {});
    st.accs = [mk('aopal0001', 3, { hp: 1.28, critd: 0.34, regen: 0.3 }, 10, 2), { u: 'abrac0001', t: 'bracelet', r: 3, s: { mp: 0.6, rg: 0.3 }, f: 12, nm: 4, nw: 0 },
      mk('aclov0001', 4, { hp: 1.84, def: 0.12, xp: 0.3 }, 40, 1, 'C02'), mk('apetl0001', 3, { hp: 1.41, luck: 0.3, gold: 0.28 }, 22, 0, 'T06'),
      mk('amorg0001', 3, { hp: 1.2, def: 0.1, xp: 0.3 }, 30, 1, 'W05'), mk('afjrd0001', 1, { hp: 0.4, regen: 0.15 }, 8, 2, 'V02'), mk('aloki0001', 4, { hp: 1.84, def: 0.12, xp: 0.3 }, 44, 0, 'V07'), mk('acomm0001', 0, { hp: 0.2 }, 2, 0, 'T01')];
    const pp = by('Petalpip'); pp.acc.necklace = 'aopal0001'; pp.acc.bracelet = 'abrac0001'; by('Cloveslet').acc.necklace = 'aclov0001'; by('Petallet').acc.necklace = 'apetl0001'; by('Snowpip').acc.necklace = 'afjrd0001';
    // the Astraea armour on Petalpip (the armour test profile)
    if (AR) { AR.enable(); const ast = st.arms.find(a => a.d === 'armour_astraea'); AR.equip(pp, ast.u); }
    if (self.HEADGEAR) { const s = P.sanitize(JSON.parse(JSON.stringify(P.serialize()))); for (const k of Object.keys(st)) delete st[k]; Object.assign(st, s); }   // (loaded as a save would be: the Opal becomes the Opal Tiara)
  });
  await page.evaluate(() => { try { window.__pp.closeSheet(); } catch (e) {} }); await page.waitForTimeout(3500); await shot('room');
  await page.evaluate(() => { const P = window.__pp; if (P.team && P.team.openTeam) P.team.openTeam(); }); await page.waitForTimeout(3000); await shot('team');
  await page.evaluate(() => window.__pp.closeSheet()); await page.waitForTimeout(500);
  // 1. the team's row of slots
  const row = await page.evaluate(() => { const P = window.__pp, st = P.st; const pp = st.others.find(p => p.name === 'Petalpip'); const h = P.acc.accRowHTML(pp, {}); const d = document.createElement('div'); d.innerHTML = h; return [...d.querySelectorAll('.aslot small')].map(e => e.textContent); });
  console.log('slot row', row.join(' · '));
  if (!BEFORE) check(row.join(' · ') === 'Armour · Bracelet · Headgears', 'the slot row reads ARMOUR · BRACELET · HEADGEARS (armour profile)', row);
  // 2. the sheet on Petalpip's Headgears (Necklace) tab
  await page.evaluate(() => { const P = window.__pp, st = P.st, pp = st.others.find(p => p.name === 'Petalpip'); P.acc.openAccs('necklace', pp.uid); });
  await page.waitForTimeout(2600); await shot('panel'); await shot('stage', 'canvas.arm-stage');
  const panel = await page.evaluate(() => ({ tabs: [...document.querySelectorAll('.ctabs .ctab')].map(b => b.textContent.trim()), note: (document.querySelector('.acc-note') || {}).textContent, title: (document.querySelector('.acc-detail h3') || {}).textContent, lines: [...document.querySelectorAll('.acc-detail .ad-lines li')].map(l => l.textContent), eyebrow: (document.querySelector('.acc-detail .eyebrow') || {}).textContent, chain: !!document.querySelector('.acc-grid svg.accsvg:not(.hgsvg)') }));
  console.log('panel', JSON.stringify(panel));
  if (BEFORE) {   // (the baseline: a fight's capture too, then done)
    await fightShots(); await browser.close(); return;
  }
  check(panel.tabs[0].startsWith('Armour') && panel.tabs[1].startsWith('Bracelet') && /^Headgears\+128% HP$/.test(panel.tabs[2]), 'tabs ARMOUR · BRACELET · HEADGEARS, HEADGEARS over its HP (+128% HP)', panel.tabs);
  check(panel.note === 'Headgears increase your pet\u2019s maximum HP. From Uncommon onwards, each piece also grants extra bonuses. Each pet wears one piece and keeps its own bonuses in battle.', 'the help copy', panel.note);
  check(panel.title === 'Opal Tiara of Ruin' && /Epic/.test(panel.eyebrow) && /floor 10/.test(panel.eyebrow) && panel.lines.join('|') === '+128% HP|+34% crit damage|+30% MP per hit', 'Petalpip wears the Opal Tiara of Ruin: Epic, floor 10, its rolls', panel);
  check(!panel.chain, 'no chain icon left in the Headgears grid');
  // the preview frame: the tips inside, about 8 % clear at the top (the canvas is transparent where nothing is drawn)
  const clear = async () => page.evaluate(() => { const cv = document.querySelector('canvas.arm-stage'), g = cv.getContext('2d'), W = cv.width, H = cv.height, d = g.getImageData(0, 0, W, H).data; let top = H; for (let y = 0; y < H && top === H; y++) for (let x = 0; x < W; x++) if (d[(y * W + x) * 4 + 3] > 20) { top = y; break; } return { top: top / H, H }; });
  // 3. try on: tap Morgana's Hat on Petalpip; nothing changes but the picture
  const before = await page.evaluate(() => { const P = window.__pp, st = P.st, pp = st.others.find(p => p.name === 'Petalpip'); return { hp: P.dun.petCombat(pp).hp, worn: pp.acc.necklace, n: st.accs.length }; });
  await page.evaluate(() => document.querySelector('.acc-tile[data-u="amorg0001"]').click()); await page.waitForTimeout(2200);
  const pv = await page.evaluate(() => { const P = window.__pp, st = P.st, pp = st.others.find(p => p.name === 'Petalpip'), H = self.HEADGEAR; return { hp: P.dun.petCombat(pp).hp, worn: pp.acc.necklace, shown: (H.ofForm(P.formOf(pp)) || {}).id, btns: [...document.querySelectorAll('.acc-detail .ad-btns button, .acc-detail .ad-btns span')].map(b => b.textContent.trim()), cmp: [...document.querySelectorAll('.ad-cmp li')].map(l => l.textContent) }; });
  await shot('preview-morgana'); await shot('stage-morgana', 'canvas.arm-stage');
  const fr = await clear();
  check(pv.hp === before.hp && pv.worn === before.worn && pv.shown === 'W05', 'tapping a piece previews it on the pet only: max HP and what it wears unchanged', pv);
  check(pv.btns.some(t => /^Wear it/.test(t)) && pv.btns.includes('Cancel'), 'Wear it and Cancel offered', pv.btns);
  check(pv.cmp.some(t => /^Max HP/.test(t)), 'before-and-after stats shown, the worn piece taken out of the sum', pv.cmp);
  check(fr.top >= 0.06, 'tall tips inside the preview with room above (top of the drawing at ' + Math.round(fr.top * 100) + '% of the height)', fr);
  await page.evaluate(() => [...document.querySelectorAll('.acc-detail .ad-btns button')].find(b => b.textContent.trim() === 'Cancel').click()); await page.waitForTimeout(500);
  const cx = await page.evaluate(() => { const P = window.__pp, st = P.st, pp = st.others.find(p => p.name === 'Petalpip'), H = self.HEADGEAR; return { shown: (H.ofForm(P.formOf(pp)) || {}).id, worn: pp.acc.necklace, hp: P.dun.petCombat(pp).hp }; });
  check(cx.shown === 'T05' && cx.worn === 'aopal0001' && cx.hp === before.hp, 'Cancel: back to the Opal Tiara, nothing changed', cx);
  // preview, then switch the pet in the sheet: the preview is cleared on both
  await page.evaluate(() => document.querySelector('.acc-tile[data-u="aloki0001"]').click()); await page.waitForTimeout(400);
  await page.evaluate(() => { const b = [...document.querySelectorAll('.acc-pets .acc-pet')].find(e => /Cloveslet/.test(e.textContent)); if (b) b.click(); }); await page.waitForTimeout(800);
  const sw = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR, pp = st.others.find(p => p.name === 'Petalpip'), cl = st.others.find(p => p.name === 'Cloveslet'); return { pp: (H.ofForm(P.formOf(pp)) || {}).id, cl: (H.ofForm(P.formOf(cl)) || {}).id, ppW: pp.acc.necklace, clW: cl.acc.necklace }; });
  check(sw.pp === 'T05' && sw.cl === 'C02' && sw.ppW === 'aopal0001' && sw.clW === 'aclov0001', 'switching the pet clears the preview, neither pet changed', sw);
  await page.waitForTimeout(1800); await shot('cloveslet-coco'); await shot('stage-cloveslet', 'canvas.arm-stage');
  // 4. wear from another pet (Petallet's Briar Tiara on Cloveslet), then take off
  await page.evaluate(() => document.querySelector('.acc-tile[data-u="apetl0001"]').click()); await page.waitForTimeout(400);
  const lbl = await page.evaluate(() => [...document.querySelectorAll('.acc-detail .ad-btns button')].map(b => b.textContent.trim()));
  check(lbl.some(t => t === 'Wear it (from Petallet)'), 'a piece worn by another pet: Wear it (from Petallet)', lbl);
  const hp1 = await page.evaluate(() => { const P = window.__pp, st = P.st; return st.others.map(p => [p.name, P.dun.petCombat(p).hp]); });
  await page.evaluate(() => [...document.querySelectorAll('.acc-detail .ad-btns button')].find(b => /^Wear it/.test(b.textContent.trim())).click()); await page.waitForTimeout(700);
  const mv = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR, cl = st.others.find(p => p.name === 'Cloveslet'), pe = st.others.find(p => p.name === 'Petallet'); return { cl: cl.acc.necklace, pe: pe.acc.necklace, clShown: (H.ofForm(P.formOf(cl)) || {}).id, peShown: (H.ofForm(P.formOf(pe)) || null), btns: [...document.querySelectorAll('.acc-detail .ad-btns span, .acc-detail .ad-btns button')].map(b => b.textContent.trim()), hp: st.others.map(p => [p.name, P.dun.petCombat(p).hp]) }; });
  check(mv.cl === 'apetl0001' && !mv.pe && mv.clShown === 'T06' && !mv.peShown && mv.btns.includes('Wearing') && mv.btns.includes('Take off'), 'Wear it moves it: Cloveslet wears the Briar Tiara, Petallet none; Wearing / Take off', mv);
  await page.evaluate(() => [...document.querySelectorAll('.acc-detail .ad-btns button')].find(b => b.textContent.trim() === 'Take off').click()); await page.waitForTimeout(500);
  const off = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR, cl = st.others.find(p => p.name === 'Cloveslet'); return { w: cl.acc.necklace, shown: H.ofForm(P.formOf(cl)) || null, hp: P.dun.petCombat(cl).hp, base: P.dun.petCombat(cl).base.hp, acc: P.dun.petCombat(cl).acc.hp || 0 }; });
  check(!off.w && !off.shown && off.hp === Math.round(off.base * (1 + off.acc)) && !off.acc, 'Take off: no headgear, no HP bonus left', off);
  // put things back: Cloveslet's Coco Crown, Petallet's Briar Tiara
  await page.evaluate(() => { const P = window.__pp, st = P.st; st.others.find(p => p.name === 'Cloveslet').acc.necklace = 'aclov0001'; st.others.find(p => p.name === 'Petallet').acc.necklace = 'apetl0001'; });
  // 5. the development gallery: all 32, nothing given
  const gal = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, n0 = st.accs.length, j0 = JSON.stringify(st.accs); H.dev(true); P.acc.renderAccs(); await new Promise(r => setTimeout(r, 300));
    const tiles = [...document.querySelectorAll('.hg-dev .acc-tile')]; tiles.find(t => t.dataset.d === 'C08').click(); await new Promise(r => setTimeout(r, 1500));
    return { n: tiles.length, ids: tiles.map(t => t.dataset.d).join(','), shown: (H.ofForm(P.formOf(P.acc.accPet ? P.acc.accPet() : st)) || {}).id, same: JSON.stringify(st.accs) === j0 && st.accs.length === n0, imgs: document.querySelectorAll('.hg-dev svg image').length }; });
  await shot('gallery'); await page.evaluate(() => { const g = document.querySelector('.hg-dev'); if (g) g.scrollIntoView({ block: 'start' }); }); await page.waitForTimeout(300); await shot('gallery-grid');
  check(gal.n === 72 && gal.imgs === 72 && gal.same, 'the development gallery shows all 72 designs (every icon drawn) and gives nothing', gal);   // (v603: all 72 with Headgears II; was 32)
  await page.evaluate(() => { self.HEADGEAR.dev(false); });
  // 6. closing the sheet clears any preview
  await page.evaluate(() => document.querySelector('.acc-tile[data-u="amorg0001"]').click()); await page.waitForTimeout(300);
  await page.evaluate(() => window.__pp.closeSheet()); await page.waitForTimeout(500);
  const cl2 = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR; return st.others.map(p => (H.ofForm(P.formOf(p)) || {}).id || null); });
  check(!cl2.includes('W05'), 'closing the sheet clears the preview', cl2);
  // 7. a narrow phone (320 x 568): long names, owner labels, the longest HP readout
  await page.setViewportSize({ width: 320, height: 568 });
  await page.evaluate(() => { const P = window.__pp, st = P.st, pe = st.others.find(p => p.name === 'Petallet'); P.acc.openAccs('necklace', pe.uid); }); await page.waitForTimeout(2200);
  const nar = await page.evaluate(() => { const over = [...document.querySelectorAll('.sheet *')].filter(e => { const r = e.getBoundingClientRect(); return r.width > 0 && (r.right > innerWidth + 1 || r.left < -1); }).length; return { over, sw: document.querySelector('.sheet') ? document.querySelector('.sheet').scrollWidth : 0, w: innerWidth }; });
  await shot('narrow'); await page.evaluate(() => { const d = document.querySelector('.acc-detail'); if (d) d.scrollIntoView({ block: 'center' }); }); await page.waitForTimeout(300); await shot('narrow-detail');
  check(nar.sw <= nar.w + 1, 'nothing runs off a 320 px screen', nar);
  await page.evaluate(() => window.__pp.closeSheet()); await page.setViewportSize({ width: 390, height: 844 }); await page.waitForTimeout(500);
  // 8. a fight
  await fightShots();
  console.log('errors', errors.length, JSON.stringify(errors.slice(0, 3)));
  check(!errors.length, 'no page errors');
  await browser.close();
  console.log(fails.length ? `FAIL headgear-ui (${fails.length})` : 'PASS headgear-ui');
  process.exit(fails.length ? 1 : 0);

  async function fightShots() {
    await page.evaluate(() => { const P = window.__pp, st = P.st, i = st.others.findIndex(p => p.name === 'Cloveslet'); if (i >= 0) P.switchPet(i); });
    await page.waitForTimeout(400);
    await page.evaluate(() => { const P = window.__pp, st = P.st; st.party = st.others.filter(p => ['Petalpip', 'Petallet', 'Snowpip'].includes(p.name)).map(p => p.uid); st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); });
    await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
    await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
    await page.waitForTimeout(2500); await shot('fight-lead');
    const lead = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR; return { name: st.name, hg: H ? (H.ofForm(P.formOf(st)) || {}).id : null, draws: P.PetGL && P.PetGL.hgStats ? P.PetGL.hgStats.draws : null }; });
    console.log('fight lead', JSON.stringify(lead));
    if (!BEFORE) {
    // frame cost: the same encounter with and without the gear (the pets' share: PetGL's time a frame), and textures after many swaps
    const perf = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, G = P.PetGL; const keep = [st, ...st.others].map(p => p.acc.necklace);
      const run = async ms => { const t0 = performance.now(), c0 = G.cost.n; let n = 0, worst = 0, last = t0, pets = 0; while (performance.now() - t0 < ms) { await new Promise(r => requestAnimationFrame(r)); const t = performance.now(); worst = Math.max(worst, t - last); last = t; n++; pets += G.cost.ema; } return { ms: (performance.now() - t0) / n, worst, pet: pets / n }; };
      // (alternating, three times each, so the encounter's own changes even out; G.cost.ema: the pets' GPU hand-over time a frame)
      const W = [], O = [], tex0 = G.hgStats.tex, d0 = G.hgStats.draws;
      for (let k = 0; k < 3; k++) { [st, ...st.others].forEach((p, i) => p.acc.necklace = keep[i]); W.push(await run(2500)); [st, ...st.others].forEach(p => p.acc.necklace = null); O.push(await run(2500)); }
      [st, ...st.others].forEach((p, i) => p.acc.necklace = keep[i]);
      const avg = (L, k) => Math.round(L.reduce((a, b) => a + b[k], 0) / L.length * 10) / 10, withGear = { frameMs: avg(W, 'ms'), petMs: avg(W, 'pet'), worst: Math.round(Math.max(...W.map(x => x.worst))) }, without = { frameMs: avg(O, 'ms'), petMs: avg(O, 'pet'), worst: Math.round(Math.max(...O.map(x => x.worst))) };
      // 60 swaps of what the lead wears (each redraws through the cache): the texture is made once, never again
      const ids = st.accs.filter(a => a.t === 'necklace').map(a => a.u); for (let i = 0; i < 60; i++) { st.acc.necklace = ids[i % ids.length]; H.preview(P.formOf(st), H.ITEMS[i % 32].id); await new Promise(r => requestAnimationFrame(r)); }
      H.preview(null); st.acc.necklace = keep[0];
      return { withGear, without, tex: [tex0, G.hgStats.tex], draws: G.hgStats.draws - d0 }; });
    console.log('perf', JSON.stringify(perf));
    check(perf.tex[1] === perf.tex[0] && perf.tex[0] <= 2, 'one headgear texture, not re-made after 60 swaps / previews', perf.tex);
    }
    // moving, jumping, dodging, attacking: the piece stays on the head (crops round the pet)
    const crop = async n => { const r = await page.evaluate(() => { const D = window.__pp.arc.game._dbg, cv = document.getElementById('arcCanvas'), rc = cv.getBoundingClientRect(); return { x: rc.left + rc.width / 2 - 110, y: rc.top + rc.height / 2 - 170, w: 220, h: 240 }; }); await page.screenshot({ path: `${L.ROOT}/shots/headgear-ui-${tag}-act-${n}.png`, clip: { x: Math.max(0, r.x), y: Math.max(0, r.y), width: r.w, height: r.h } }); };
    await page.keyboard.down('ArrowRight'); await page.waitForTimeout(500); await crop('run'); await page.keyboard.up('ArrowRight');
    await page.keyboard.press(' '); await page.waitForTimeout(220); await crop('jump'); await page.waitForTimeout(900);
    await page.keyboard.press('Shift'); await page.waitForTimeout(120); await crop('dodge'); await page.waitForTimeout(800);
    await page.keyboard.down('f'); await page.waitForTimeout(350); await crop('attack'); await page.keyboard.up('f'); await page.waitForTimeout(600);
    await page.keyboard.press('w'); await page.waitForTimeout(1600); await shot('fight-switched');
    const sw2 = await page.evaluate(() => { const P = window.__pp, D = P.arc.game._dbg, H = self.HEADGEAR, m = D.party ? D.party[typeof D.cur === 'function' ? D.cur() : D.cur] : null, p = m ? m.p : null; const it = H && p && p.acc && p.acc.necklace ? P.st.accs.find(a => a.u === p.acc.necklace) : null; return { who: p ? p.name : null, hg: H && p ? (H.ofForm(P.formOf(p)) || {}).id || null : null, want: it ? H.designId(it) : null, draws: P.PetGL && P.PetGL.hgStats ? P.PetGL.hgStats.draws : null }; });
    console.log('after switch', JSON.stringify(sw2));
    if (BEFORE) return;
    check(lead.name === 'Cloveslet' && lead.hg === 'C02' && lead.draws > 0, 'in the Tower: Cloveslet leads wearing the Coco Crown, drawn on the GPU', lead);
    check(sw2.who && sw2.who !== 'Cloveslet' && sw2.hg === sw2.want && sw2.draws > 0, 'switched to the next pet: ' + sw2.who + ' shows its own piece at once (' + sw2.hg + ')', sw2);
    await page.evaluate(() => window.__pp.closeArcade(true)); await page.waitForTimeout(800);
  }
})().catch(e => { console.error(e); process.exit(2); });
