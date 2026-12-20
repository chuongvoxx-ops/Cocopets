// v603 HG2 (Headgears II) in the menus, on a phone (390 x 844, 2x) and a narrow one (320 x 568):
//  - Developer tools > Headgears: "Add all 72 headgears to my bag" (nothing given before the tap; owned designs skipped; over a
//    full bag; the toast; saved: a real page reload keeps them twice; a second tap adds nothing), the gallery switch's text (72);
//  - the Headgears tab: every new piece's picture drawn from its family texture (the kit's sprite pixels), the item card with its
//    style, description and "Pairs with" hint, the try-on preview framing the tall pieces whole (Kitsune Crest, Glacier Crown,
//    Rose Window Tiara on the violet cub), cancel, Wear it from another pet, take off; the gallery with all 72;
//  - team portraits (the pet strip and the Team screen's pictures) show the worn headgear;
//  - the family textures fetched only when needed, one request each, a late picture for a family nobody wears any more let go.
// captures: shots/hg40-ui-*.png. usage: node tests/_headgear40-ui.js
const L = require('./_headgear40-lib.js'), fs = require('fs');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); if (!ok) fails.push(what); };
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true }); const shot = n => page.screenshot({ path: `${L.ROOT}/shots/hg40-ui-${n}.png` });
  // (the textures loaded: requests that finished; the first candidate folder, headgear/ beside a website's page, does not exist in a test build)
  const reqs = []; page.on('requestfinished', r => { const u = r.url(); if (/headgear\/hg-/.test(u)) reqs.push(u.replace(/^.*\//, '')); });
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const r0 = await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, H = self.HEADGEAR;
    st.accs = []; for (let i = 0; i < 148; i++) st.accs.push(A.rollAccessory(20, { t: ['ring', 'bracelet'][i % 2], r: i % 6 }));
    const k = A.rollAccessory(40, { t: 'necklace', r: 4 }); k.hg = 'hg_oni_kabuto'; const t5 = A.rollAccessory(40, { t: 'necklace', r: 3 }); t5.hg = 'T05'; st.accs.push(k, t5);
    st.acc.necklace = k.u; H.dev(false); return { n: st.accs.length, ga: st.accs.filter(a => a.ga).length, loaded: H.ATLAS40.loaded() }; });
  check(r0.n === 150 && !r0.ga, 'setup: a full bag (150), the lead wearing the Oni Kabuto; nothing given', r0);
  // the button
  const r1 = await page.evaluate(async () => { const P = window.__pp, st = P.st; P.openDev(); await new Promise(r => setTimeout(r, 600));
    const b = document.querySelector('[data-go="dev-hgall"]'); if (!b) return { btn: false }; b.scrollIntoView({ block: 'center' }); await new Promise(r => setTimeout(r, 200));
    const label = b.textContent, note = b.closest('.setting').textContent; return { btn: true, label, note, gal: [...document.querySelectorAll('[data-go="dev-hgdev"]')].map(x => x.closest('.setting').textContent)[0] }; });
  await shot('dev');
  check(r1.btn && /Add all 72 headgears to my bag/.test(r1.label) && /70 now/.test(r1.note) && /all 72 designs/.test(r1.gal), 'Developer tools > Headgears: the button and the gallery text (72)', r1);
  const r2 = await page.evaluate(async () => { const P = window.__pp, st = P.st, before = JSON.stringify(st.accs); document.querySelector('[data-go="dev-hgall"]').click(); await new Promise(r => setTimeout(r, 400));
    const toast = [...document.querySelectorAll('.toast, #toast, [role="status"]')].map(e => e.textContent).join(' | '), ga = st.accs.filter(a => a.ga);
    return { n: st.accs.length, ga: ga.length, toast, kept: JSON.stringify(st.accs.filter(a => !a.ga)) === before, uniq: new Set(st.accs.map(a => a.u)).size === st.accs.length }; });
  check(r2.n === 220 && r2.ga === 70 && r2.kept && r2.uniq && /Added 70 headgears/.test(r2.toast) && /2 you had already/.test(r2.toast), 'tap: 70 added over the full bag, everything else kept; the toast', r2);
  await page.evaluate(() => window.__pp.saveLocalNow());
  for (let i = 0; i < 2; i++) { await page.reload(); await page.waitForFunction(() => window.__pp && window.__pp.st, null, { timeout: 20000 }); await page.waitForTimeout(1500); }
  const r3 = await page.evaluate(async () => { const P = window.__pp, st = P.st; const n = st.accs.length, ga = st.accs.filter(a => a.ga).length; P.openDev(); await new Promise(r => setTimeout(r, 500)); document.querySelector('[data-go="dev-hgall"]').click(); await new Promise(r => setTimeout(r, 300));
    return { n, ga, after: st.accs.length, worn: (self.HEADGEAR.design(self.HEADGEAR.itemOf(st)) || {}).id }; });
  check(r3.n === 220 && r3.ga === 70 && r3.after === 220 && r3.worn === 'hg_oni_kabuto', 'reloaded twice: all kept, the lead still wears the Oni Kabuto; a second tap adds nothing', r3);
  // the Headgears tab
  const r4 = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR; P.closeSheet && P.closeSheet(); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true;
    P.acc.openAccs('necklace'); for (const k of H.FAM40_ORDER) await new Promise(r => H.ATLAS40.onReady(k, r)); await new Promise(r => setTimeout(r, 1500));
    const tiles = [...document.querySelectorAll('.acc-grid:not(.hg-dev) .acc-tile')]; return { tiles: tiles.length, pics: document.querySelectorAll('.acc-grid:not(.hg-dev) .acc-tile svg image').length, ghosts: document.querySelectorAll('.acc-grid svg[data-hg-ico]').length, detail: (document.querySelector('.hg-detail h3') || {}).textContent, pair: (document.querySelector('.hg-detail .hg-pair') || {}).textContent }; });
  await shot('tab');
  check(r4.tiles === 72 && r4.pics === 72 && !r4.ghosts, 'the Headgears tab: all 72 pieces, every picture drawn from the art', r4);
  check(/Oni Kabuto/.test(r4.detail) && /Pairs with: Oni Warden/.test(r4.pair || ''), 'the worn piece\'s card: name and "Pairs with: Oni Warden" (styling only)', r4);
  // preview the tall pieces on the violet cub; the preview frame holds each whole
  const r5 = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, viola = st.others.find(p => p.name === 'Viola');
    document.querySelector(`[data-go="acc-who"][data-uid="${viola.uid}"]`).click(); await new Promise(r => setTimeout(r, 900));
    const out = [];
    for (const id of ['hg_kitsune_crest', 'hg_glacier_crown', 'hg_rose_window_tiara', 'hg_orrery_hat']) { const a = st.accs.find(x => x.hg === id && x.t === 'necklace'); document.querySelector(`[data-go="acc-pick"][data-u="${a.u}"]`).click(); await new Promise(r => setTimeout(r, 1300));
      const cv = document.querySelector('.arm-stage canvas') || document.querySelector('.arm-stage'), c = cv.getContext ? cv.getContext('2d') : null; let topRow = -1, clipped = 0;
      if (c) { const d = c.getImageData(0, 0, cv.width, cv.height).data; for (let y = 0; y < cv.height && topRow < 0; y++) for (let x = 0; x < cv.width; x++) if (d[(y * cv.width + x) * 4 + 3] > 20) { topRow = y; break; } for (let x = 0; x < cv.width; x++) if (d[x * 4 + 3] > 20) clipped++; }
      out.push({ id, shown: (H.ofForm(P.formOf(viola)) || {}).id, worn: (H.design(H.itemOf(viola)) || {}).id || null, topPct: cv.height ? +(topRow / cv.height).toFixed(3) : null, clipped, h: cv.height, eyebrow: (document.querySelector('.hg-detail .eyebrow') || {}).textContent, pair: (document.querySelector('.hg-detail .hg-pair') || {}).textContent }); }
    return out; });
  await shot('preview-orrery');
  check(r5.every(o => o.shown === o.id && o.worn === null && o.topPct > 0.02 && !o.clipped), 'preview on the violet cub: each tall piece shown whole (top row clear of the frame), nothing worn', r5.map(o => [o.id, o.topPct, o.clipped]));
  check(r5.every(o => /Pairs with:/.test(o.pair || '')), 'every new piece\'s card shows its pairing hint', r5.map(o => o.pair));
  // cancel; wear it from another pet (the lead's Kabuto); take off
  const r6 = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, viola = st.others.find(p => p.name === 'Viola'), hp = p => P.dun.petCombat(p).hp;
    const cancel = [...document.querySelectorAll('.hg-detail .btn')].find(b => /Cancel/.test(b.textContent)); cancel.click(); await new Promise(r => setTimeout(r, 500));
    const afterCancel = (H.ofForm(P.formOf(viola)) || null), v0 = hp(viola), s0 = hp(st);
    const k = st.accs.find(a => a.hg === 'hg_oni_kabuto' && !a.ga); document.querySelector(`[data-go="acc-pick"][data-u="${k.u}"]`).click(); await new Promise(r => setTimeout(r, 600));
    const wearBtn = document.querySelector('.hg-detail [data-go="acc-eq"]'), label = wearBtn.textContent; wearBtn.click(); await new Promise(r => setTimeout(r, 700));
    const moved = { viola: (H.design(H.itemOf(viola)) || {}).id, lead: H.itemOf(st), vHp: hp(viola) - v0, sHp: s0 - hp(st) };
    await new Promise(r => setTimeout(r, 400)); document.querySelector('.ad-btns [data-go="acc-off"]').click(); await new Promise(r => setTimeout(r, 500));
    return { afterCancel, label, moved, off: H.itemOf(viola), vBack: hp(viola) === v0 }; });
  check(r6.afterCancel === null && /from Snow/.test(r6.label) && r6.moved.viola === 'hg_oni_kabuto' && !r6.moved.lead && r6.moved.vHp > 0 && r6.moved.vHp === r6.moved.sHp && !r6.off && r6.vBack, 'cancel restores; Wear it (from Snow) moves the piece and exactly its HP; Take off removes it', r6);
  // put it back on the lead for the portraits; the gallery
  await page.evaluate(async () => { const P = window.__pp, st = P.st; const k = st.accs.find(a => a.hg === 'hg_oni_kabuto' && !a.ga); st.acc.necklace = k.u; const v = st.others.find(p => p.name === 'Viola'); v.acc.necklace = st.accs.find(a => a.hg === 'hg_orrery_hat').u; st.others.find(p => p.name === 'Fern').acc.necklace = st.accs.find(a => a.hg === 'hg_kitsune_crest').u; self.HEADGEAR.preview(null); P.acc.renderAccs(); await new Promise(r => setTimeout(r, 1200)); });
  await shot('tab-worn');
  const r7 = await page.evaluate(async () => { const P = window.__pp, H = self.HEADGEAR; H.dev(true); P.acc.renderAccs(); await new Promise(r => setTimeout(r, 900)); const g = document.querySelector('.hg-dev'); g.scrollIntoView({ block: 'start' }); await new Promise(r => setTimeout(r, 400));
    return { n: document.querySelectorAll('.hg-dev .acc-tile').length, imgs: document.querySelectorAll('.hg-dev svg image').length, h: document.querySelector('.hg-dev-h').textContent }; });
  await shot('gallery');
  const r7b = await page.evaluate(async () => { const t = document.querySelector('.hg-dev [data-d="hg_kitsune_crest"]'); t.click(); await new Promise(r => setTimeout(r, 1300)); document.querySelector('.hg-detail').scrollIntoView({ block: 'start' }); await new Promise(r => setTimeout(r, 300)); return { eyebrow: document.querySelector('.hg-detail .eyebrow').textContent, pair: (document.querySelector('.hg-detail .hg-pair') || {}).textContent }; });
  await shot('gallery-detail');
  check(r7.n === 72 && r7.imgs === 72 && /all 72 designs/.test(r7.h) && /Fox headdress · Lantern Festival · HF05/.test(r7b.eyebrow) && /Nine Tails/.test(r7b.pair || ''), 'the gallery: all 72 with pictures; a new design\'s card (style, family, code, pairing)', [r7, r7b]);
  await page.evaluate(() => self.HEADGEAR.dev(false));
  // portraits: the pet strip's pictures (page pictures framed with the headgear) and the Team screen
  const r8 = await page.evaluate(async () => { const P = window.__pp; P.acc.renderAccs(); await new Promise(r => setTimeout(r, 800)); const strip = [...document.querySelectorAll('.acc-pets .acc-pet svg')].map(s => s.querySelectorAll('image.p-hg').length);
    P.closeSheet && P.closeSheet(); P.team.openTeam(); await new Promise(r => setTimeout(r, 1800)); return { strip }; });
  await shot('team');
  check(r8.strip.filter(Boolean).length >= 3, 'team portraits (the pet strip) show the worn headgears', r8);
  // narrow phone
  await page.setViewportSize({ width: 320, height: 568 }); await page.evaluate(async () => { const P = window.__pp; P.closeSheet && P.closeSheet(); P.acc.openAccs('necklace'); await new Promise(r => setTimeout(r, 1200)); });
  const nar = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: innerWidth, sheet: (document.querySelector('.sheet') || document.body).scrollWidth }));
  await shot('narrow');
  check(nar.sw <= nar.w + 1, 'nothing runs off a 320 px screen', nar);
  const uniq = [...new Set(reqs.map(u => u.replace(/\?.*$/, '')))];
  check(uniq.length === 8 && uniq.every(u => /\.webp$/.test(u)) && reqs.every(u => /\?v=603/.test(u)) && reqs.length <= 8 + 2, 'the family textures: WebP with ?v=603, each fetched once a page load when needed (the worn one at each reload; all eight once the tab showed them)', [reqs.length, uniq]);
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `FAIL headgear40-ui (${fails.length})` : 'PASS headgear40-ui');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
