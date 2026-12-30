// The Shop (v626 HS: at the town's market stall; the house's shop room is gone): everything is for sale there (crystals, boxes and eggs
// as test purchases, Fusion Stones, the special foods, pantry food and drinks); buying spends the right money and fills
// the pantry; crystals and stones bought there come back to it; the new foods do what they say for any pet (from Team
// and the Feed tray); every treasure box holds a bond treat; the Tower drops them; they survive a save.
// usage: node tests/shop.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + path.resolve(__dirname, '../test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 15000 }); await page.waitForTimeout(300);
  const fails = []; const check = (ok, what) => { if (!ok) fails.push(what); };
  const S = await page.evaluate(() => {
    const P = window.__pp; P.quickStart('Lead'); P.st.coins = 5000; P.st.crystals = 700; P.st.energy = 100; P.st.dlv = 10;
    for (let i = 0; i < 2; i++) { const f = P.newPetFields('Pal' + i, P.makeGenome(P.mulberry32(i * 17 + 3))); f.dlv = [12, 40][i]; f.xp = [500, 3000][i]; P.st.others.push(f); }
    return { others: P.st.others.map(p => p.uid) };
  });
  // 1. the Shop in town (v626 HS: the house's shop room is gone): stall D and the coin pill open it
  await page.evaluate(() => { const F = globalThis.HubFacilities; F.places().find(p => p.id === 'stallD').open(); }); await page.waitForTimeout(400);
  const sh = await page.evaluate(() => ({ kind: window.__pp.sheetKind, txt: document.querySelector('#sheet').textContent.replace(/\s+/g, ' '), rows: [...document.querySelectorAll('.shop-row')].map(r => r.querySelector('b').textContent) }));
  check(sh.kind === 'shop', 'the town stall opens the Shop');
  check(/5,?000 crystals/.test(sh.txt) && /\$10\.00/.test(sh.txt) && /TEST MODE/.test(sh.txt), 'the Shop sells 5000 crystals for $10 as a test purchase');
  check(/Fusion Stones/.test(sh.txt) && /Gift Boxes/.test(sh.txt), 'with tabs for Fusion Stones and gift boxes');
  await page.evaluate(() => document.querySelector('[data-sh="more"]').click()); await page.waitForTimeout(300);   // v717: food, eggs, cards and pearls: one page away
  Object.assign(sh, await page.evaluate(() => ({ txt: document.querySelector('#sheet').textContent.replace(/\s+/g, ' '), rows: [...document.querySelectorAll('.shop-row')].map(r => r.querySelector('b').textContent) })));
  check(/Mystery egg/.test(sh.txt) && /Pearls/.test(sh.txt), 'and eggs and pearls');
  check(['Ambrosia', 'Moon honeycomb', 'Grand feast', 'Heart tart', 'Kindred sundae', 'Carrots', 'Star soda'].every(n => sh.rows.includes(n)), 'and every food: ' + sh.rows.join(', '));
  await page.screenshot({ path: path.resolve(__dirname, '../shots/shop-sheet.png') });
  await page.evaluate(() => { const el = document.querySelector('[data-shop-sec="levels"]'); el.scrollIntoView(); }); await page.waitForTimeout(200);
  await page.screenshot({ path: path.resolve(__dirname, '../shots/shop-food.png') });
  // 2. buying food: coins for most, crystals for the feast; refusing when short
  const buy = (k, n) => page.evaluate(([k, n]) => { const b = document.querySelector(`[data-go="shop-buy"][data-k="${k}"][data-n="${n}"]`); b.click(); const P = window.__pp; return { coins: P.st.coins, crystals: P.st.crystals, have: P.st.pantry[k] || 0, sheet: P.sheetKind }; }, [k, n]);
  const b1 = await buy('hearttart', 5); check(b1.coins === 5000 - 2000 && b1.have === 5 && b1.sheet === 'supply', 'five heart tarts cost 2000 coins and land in the pantry');
  const b2 = await buy('honeycomb', 1); check(b2.coins === 3000 - 250 && b2.have === 1, 'moon honeycomb costs 250 coins');
  const b3 = await buy('feast', 1); check(b3.crystals === 100 && b3.have === 1, 'a grand feast costs 600 crystals');
  const b4 = await buy('feast', 1); check(b4.crystals === 100 && b4.have === 1, 'without the crystals the feast is refused');
  const b5 = await buy('sundae', 1); check(b5.have === 1 && b5.coins === 2750 - 600, 'a kindred sundae costs 600 coins');
  // 3. crystals bought from the Shop come back to the Shop, and so does a Fusion Stone
  // (v460 META: crystal packs go through the checkout; with none set up only the development-only mock can add them)
  await page.evaluate(() => { window.__pp.st.devPay = true; window.__pp.shop.openShop('crystals'); document.querySelector('[data-sh="pack"][data-id="cr5k"]').click(); }); await page.waitForTimeout(250);
  const cf = await page.evaluate(() => ({ kind: window.__pp.sheetKind, back: [...document.querySelectorAll('#sheet [data-go]')].map(b => b.dataset.go) }));
  check(cf.kind === 'checkout' && cf.back.includes('pay-mock') && cf.back.includes('shop'), 'the (mock) checkout goes back to the Shop');
  await page.evaluate(() => { document.querySelector('[data-go="pay-mock"][data-r="success"]').click(); document.querySelector('#sheet [data-go="shop"]').click(); window.__pp.st.devPay = false; }); await page.waitForTimeout(300);
  const c2 = await page.evaluate(() => ({ c: window.__pp.st.crystals, kind: window.__pp.sheetKind }));
  check(c2.c === 5100 && c2.kind === 'shop', 'the mock purchase adds 5000 crystals, then back to the Shop');
  await page.evaluate(() => { window.__pp.shop.openShop('stones'); document.querySelector('[data-sh="stone"][data-id="one"]').click(); }); await page.waitForTimeout(500);
  await page.evaluate(() => document.querySelector('[data-sh="buy"]').click()); await page.waitForTimeout(300);
  const s2 = await page.evaluate(() => ({ c: window.__pp.st.crystals, s: window.__pp.st.fusionStones, kind: window.__pp.sheetKind }));
  check(s2.c === 4600 && s2.s === 1 && s2.kind === 'shop', 'a Fusion Stone costs 500 crystals and the Shop stays open');
  // 4. feeding another pet from Team: half a level, twenty levels, two and three bond levels
  const T = await page.evaluate(async (uid) => {
    const P = window.__pp, A = P.shop, p = P.st.others.find(o => o.uid === uid);
    P.team.openTeam(uid); await new Promise(r => setTimeout(r, 200));
    const feed = k => { const b = document.querySelector(`[data-go="team-feed"][data-k="${k}"]`); if (!b) return 'no button'; b.click(); return null; };
    const L0 = p.dlv, x0 = p.dxp || 0, need0 = A.dunXpNeed(L0), half = A.foodXP('honeycomb', p);
    const e1 = feed('honeycomb'); const after1 = { L: p.dlv, x: p.dxp };
    const L1 = p.dlv, x1 = p.dxp; const e2 = feed('feast'); const after2 = { L: p.dlv, x: p.dxp };
    const B0 = A.bondInfo(p.xp); const e3 = feed('hearttart'); const B1 = A.bondInfo(p.xp); const e4 = feed('sundae'); const B2 = A.bondInfo(p.xp);
    const has = !!document.querySelector('.tm-feed');
    return { has, e: [e1, e2, e3, e4], L0, x0, need0, half, after1, L1, x1, after2, B0, B1, B2, pantry: Object.assign({}, P.st.pantry) };
  }, S.others[0]);
  check(T.has && T.e.every(e => !e), 'Team has a feed panel with the new foods: ' + T.e.join(','));
  check(T.half === Math.ceil(T.need0 / 2) && (T.after1.L > T.L0 || T.after1.x === T.x0 + T.half), 'moon honeycomb is half of the next level');
  check(T.after2.L === T.L1 + 20 && T.after2.x === T.x1, 'a grand feast is twenty levels, progress kept');
  check(T.B1.level === T.B0.level + 2 && Math.abs(T.B1.into - T.B0.into) < 1 && T.B2.level === T.B0.level + 5 && Math.abs(T.B2.into - T.B0.into) < 1, 'a heart tart is two bond levels and a kindred sundae three, progress kept');
  await page.screenshot({ path: path.resolve(__dirname, '../shots/shop-team-feed.png') });
  // 5. v717: the pet you play is fed in the Party too (the Feed button is gone); a day's first meal counts for the feeding streak
  const F = await page.evaluate(async () => { const P = window.__pp, A = P.shop; P.st.pantry.hearttart = 2; P.st.lastFedDay = null; const b0 = A.bondInfo(P.st.xp).level; P.team.openTeam(P.st.uid); await new Promise(r => setTimeout(r, 300)); const b = document.querySelector('[data-go="team-feed"][data-k="hearttart"]'); if (b) b.click(); return { has: !!b, b0, b1: A.bondInfo(P.st.xp).level, fed: P.st.lastFedDay }; });
  check(F.has && F.b1 >= F.b0 + 2 && F.fed, `a heart tart gives the pet you play two bond levels (${F.b0} → ${F.b1})`);
  // 6. treasure boxes always hold a bond treat; the Tower drops the new foods; the pantry survives a save
  const G = await page.evaluate(() => {
    const P = window.__pp, A = P.shop; let treats = 0, lv = 0; const R = P.mulberry32(77);
    for (let i = 0; i < 200; i++) { const r = (P.dun.rollGiftBox || P.rollGiftBox)(R, 0); if (r.treat === 'hearttart' || r.treat === 'sundae') treats++; if (r.lvFood) lv++; }
    const before = Object.assign({}, P.st.pantry), out = (P.dun.applyGiftBox || P.applyGiftBox)((P.dun.rollGiftBox || P.rollGiftBox)(P.mulberry32(5), 0)), got = out.filter(o => o.kind === 'food').map(o => o.crop);
    const drops = A.FOOD_DROPS.map(d => d[0]), boss = A.BOSS_FOOD.map(d => d[0]);
    const saved = P.sanitize(JSON.parse(JSON.stringify(P.serialize ? P.serialize() : P.st)));
    return { treats, lv, got, drops, boss, keep: ['hearttart', 'sundae', 'honeycomb', 'feast'].map(k => [k, (P.st.pantry[k] || 0), saved && saved.pantry ? saved.pantry[k] || 0 : -1]) };
  });
  check(G.treats === 200 && G.lv > 20 && G.lv < 90, `every box has a bond treat (${G.treats}/200), some a level food (${G.lv})`);
  check(G.got.some(k => k === 'hearttart' || k === 'sundae'), 'opening a box puts its treat in the pantry: ' + G.got.join(','));
  check(['hearttart', 'sundae', 'honeycomb'].every(k => G.drops.includes(k)) && ['hearttart', 'sundae', 'honeycomb', 'feast'].every(k => G.boss.includes(k)), 'monsters and bosses drop the new foods');
  check(G.keep.every(([k, a, b]) => a === b), 'the new foods survive a save: ' + JSON.stringify(G.keep));
  console.log(JSON.stringify({ sh: sh.rows, b1, b2, b3, b4, b5, c2, s2, T, F, G }));
  console.log(fails.length ? 'shop FAIL: ' + fails.join('; ') : 'shop OK');
  console.log('errors', errors.length, errors.slice(0, 5));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
