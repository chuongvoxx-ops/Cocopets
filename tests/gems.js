// (v480 MG) Evolution gemstones after the mini-games: rift stage clears (a chance), every boss beaten (rifts and the Tower), a
// first seal (a Starstone) and the Anima gates (their own Anima's gem, a Starstone the first time) drop them, and the
// results screen lists them. Also: no arcade stage, star or stage list is left anywhere, and the world map still renders.
// The results are driven straight through arcFinish with a stand-in stage (no floor is loaded), so the run is quick.
// usage: HTML=test-x.html node tests/gems.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + path.resolve(process.env.HTML || path.resolve(__dirname, '..', 'test.html')));
  await page.waitForFunction(() => window.__pp, null, { timeout: 30000 }); await page.waitForTimeout(300);
  const fails = []; const check = (ok, what, info) => { if (!ok) fails.push(what + (info ? ' ' + JSON.stringify(info) : '')); };
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Gemmy'); P.st.energy = 100; P.st.dun.best = 40; P.st.dlv = 60; P.st.gems = {}; });
  // a finish through the real result code, with a stand-in stage: def is what the stage would carry (its rift, if any)
  const finish = (def, s, win, data, keepOpen) => page.evaluate(async ([def, s, win, data, keepOpen]) => {
    const P = window.__pp, A = P.arc;
    // (v480 MG) an earlier stand-in finish's results panel still shows ~650 ms after it (if the stage screen is open again by
    // then): let those timers run out while it is closed, so the panel read below is this finish's own
    if (keepOpen) { A.open = false; await new Promise(r => setTimeout(r, 900)); }
    const g0 = Object.assign({}, P.st.gems);
    A.open = true; A.mode = 'dungeon'; A.state = 'play'; A.s = s; A.api = { def }; document.getElementById('arcade').hidden = false;
    P.arcFinish(win, 0, 0, '', data || {});
    const got = {}; for (const k in P.st.gems) { const d = (P.st.gems[k] || 0) - (g0[k] || 0); if (d) got[k] = d; }
    if (!keepOpen) { A.open = false; return { got }; }
    await new Promise(r => setTimeout(r, 700));
    const lines = [...document.querySelectorAll('#arcPanel .rewards li')].map(li => li.textContent);
    P.closeArcade(true); return { got, lines };
  }, [def, s, win, data, keepOpen]);
  const ids = await page.evaluate(() => { const P = window.__pp; const rid = Object.keys(P.RIFT_BY_ID).find(id => P.RIFT_PLAN.some(r => r.id === id && !r.zero && !r.final)) || Object.keys(P.RIFT_BY_ID)[0];
    const Rf = P.RIFT_BY_ID[rid], fi = Rf.stages.findIndex(s => s.kind !== 'boss'), bi = Rf.stages.findIndex((s, i) => s.kind === 'boss' && i < Rf.stages.length - 1);
    return { rid, n: Rf.stages.length, fi, bi, fkind: Rf.stages[fi].kind, gate: Object.keys(P.RIFT_GATES)[0] }; });
  // 1. a cleared fight or puzzle stage: about two times in five, never a Starstone
  let n = 0, stars = 0; const N = 300;
  const many = await page.evaluate(([rid, fi, fkind, N]) => { const P = window.__pp, A = P.arc; let n = 0, stars = 0, crystals = 0;
    for (let i = 0; i < N; i++) { const g0 = Object.values(P.st.gems).reduce((a, b) => a + b, 0), s0 = P.st.gems.starstone || 0, c0 = P.st.crystals || 0; A.open = true; A.mode = 'dungeon'; A.state = 'play'; A.api = { def: { rift: { id: rid, stage: fi, kind: fkind } } }; P.riftState().prog[rid] = fi; P.arcFinish(true, 0, 0, '', {}); A.open = false;
      n += Object.values(P.st.gems).reduce((a, b) => a + b, 0) - g0; stars += (P.st.gems.starstone || 0) - s0; crystals += (P.st.crystals || 0) - c0; P.st.gems = {}; }
    return { n, stars, crystals }; }, [ids.rid, ids.fi, ids.fkind, N]);
  check(many.n / N > 0.3 && many.n / N < 0.5, 'a rift stage clear gives a gem about 2 times in 5', many);
  check(many.stars === 0, 'a fight or puzzle stage never gives a Starstone', many);
  check(many.crystals === 5 * N, 'a rift stage clear pays 5 crystals', many);
  // 2. the results screen lists the gem
  let seen = null; for (let i = 0; i < 12 && !seen; i++) { const r = await finish({ rift: { id: ids.rid, stage: ids.fi, kind: ids.fkind } }, 1000 + ids.fi, true, {}, true); if (Object.keys(r.got).length) seen = r; }
  check(seen && seen.lines.some(l => /Rose Quartz|Amethyst|Citrine|Emerald|Sapphire|gemstones/.test(l)), 'the rift results list the gem', seen);
  // 3. a rift boss: always at least one gem; a gem picked up in the fight counts
  for (let i = 0; i < 20; i++) { const r = await finish({ rift: { id: ids.rid, stage: ids.bi, kind: 'boss' }, bossName: 'Test' }, 1000 + ids.bi, true, {}); const c = Object.values(r.got).reduce((a, b) => a + b, 0); if (c < 1) { check(false, 'a rift boss gives at least one gem', r); break; } }
  const picked = await finish({ rift: { id: ids.rid, stage: ids.bi, kind: 'boss' }, bossName: 'Test' }, 1000 + ids.bi, true, { gems: ['emerald'] });
  check((picked.got.emerald || 0) >= 1, 'a gem picked up in a rift is kept now', picked);
  // 4. a lost stage gives none
  const lost = await finish({ rift: { id: ids.rid, stage: ids.bi, kind: 'boss' }, bossName: 'Test' }, 1000 + ids.bi, false, { gems: ['emerald'] });
  check(!Object.keys(lost.got).length, 'a lost stage gives no gem', lost);
  // 5. the first seal: a Starstone
  const seal = await page.evaluate(rid => { const P = window.__pp; const RS = P.riftState(); delete RS.seals[rid]; return P.RIFT_BY_ID[rid].stages.length - 1; }, ids.rid);
  const sealed = await finish({ rift: { id: ids.rid, stage: seal, kind: 'boss' }, bossName: 'Test' }, 1000 + seal, true, {});
  check((sealed.got.starstone || 0) >= 1, 'a first seal gives a Starstone', sealed);
  // 6. an Anima gate: its own Anima's gem every time, a Starstone the first time
  const gem = await page.evaluate(id => { const P = window.__pp, r = P.RIFT_PLAN.find(q => q.id === id); return P.ANIMAS[r.gate.anima].gem; }, ids.gate);
  await page.evaluate(id => { delete window.__pp.riftState().gates[id]; }, ids.gate);
  const g1 = await finish({ rift: { id: ids.gate, stage: -1, kind: 'gate', gate: true } }, 2000, true, {});
  check((g1.got[gem] || 0) >= 1 && (g1.got.starstone || 0) >= 1, 'a first gate clear gives its Anima\'s gem and a Starstone', { gem, g1 });
  const g2 = await finish({ rift: { id: ids.gate, stage: -1, kind: 'gate', gate: true } }, 2000, true, {}, true);
  check((g2.got[gem] || 0) >= 1 && g2.lines.some(l => /bond level/.test(l)), 'a gate cleared again gives its Anima\'s gem (and bond)', { gem, g2 });
  // 7. a Tower boss floor: always a gem now; the results say so
  const bossN = await page.evaluate(() => { const P = window.__pp; for (let n = 2; n < 40; n++) if (P.floorDef(n).boss) return n; return 4; });
  for (let i = 0; i < 10; i++) { const r = await finish({}, bossN, true, { kills: 3 }, i === 0); if (!Object.values(r.got).reduce((a, b) => a + b, 0)) { check(false, 'a Tower boss floor always gives a gem', { bossN, r }); break; } if (i === 0) check(r.lines.some(l => /Rose Quartz|Amethyst|Citrine|Emerald|Sapphire|Starstone|gemstones/.test(l)), 'the Tower results list the gem', r); }
  // 8. the drop leans to the gem a pet needs (a Junior needs an Amethyst... the active pet's next stage's gem)
  const lean = await page.evaluate(() => { const P = window.__pp; P.st.gems = {}; const need = P.STAGES[P.st.stage + 1].gem; let hit = 0; for (let i = 0; i < 400; i++) if (P.gem.gemRoll() === need) hit++; return { need, share: hit / 400 }; });
  check(lean.share > 0.55, 'gem rolls lean to the gem the pet needs next', lean);
  // 9. nothing of the arcade left: no stage list, no stars pill, GAMES holds the dungeon only; the world map renders
  const left = await page.evaluate(async () => { const P = window.__pp; P.openMap(); await new Promise(r => setTimeout(r, 600)); const o = { games: Object.keys(P.GAMES), stars: !!document.getElementById('mapStars'), spots: document.querySelectorAll('[data-wm]').length, canvas: !!document.querySelector('#worldCanvas canvas'), world: typeof P.WORLDS, start: typeof P.startStage, stages: document.querySelectorAll('.tstage,.mnode').length }; P.closeMap(); return o; });
  check(left.games.join() === 'dungeon' && !left.stars && left.spots > 10 && left.canvas && left.world === 'undefined' && left.start === 'undefined' && !left.stages, 'no arcade left; the world map renders', left);
  // 10. the evolution card points at the rifts
  const card = await page.evaluate(async () => { const P = window.__pp; P.st.gems = {}; P.st.xp = 5000; P.openCard(); await new Promise(r => setTimeout(r, 300)); const t = document.querySelector('#sheet').innerText; const b = document.querySelector('#sheet [data-go="map"][data-gem]'); if (b) b.click(); await new Promise(r => setTimeout(r, 400)); const o = { text: /rift stages/.test(t), btn: !!b, tab: P.dun.tab, mapOpen: P.mapOpen }; P.closeMap(); return o; });
  check(card.text && card.btn && card.mapOpen && card.tab === 'rift', 'the evolution card says where gems come from and opens the rifts', card);
  console.log(JSON.stringify({ ids, many, seen: seen && seen.lines, sealed: sealed.got, g1: g1.got, g2: g2.got, bossN, lean, left, card }));
  console.log(fails.length ? 'gems FAIL: ' + fails.join('; ') : 'gems OK');
  console.log('errors', errors.length, errors.slice(0, 5));
  await browser.close();
  process.exit(fails.length || errors.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
