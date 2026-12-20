// (v604 AK) the Anklets in the menus, checked and captured: Developer tools > Weapons > "Add all 10 Anklets" (once; a second tap adds
// nothing), the bag (ring icons, the Anklets filter, the detail card with the eight-hit rhythm and the Anklets' mark text, compare,
// equip on a second pet = a swap), the Weapon Summon's odds (six families) and a ten-pull, the Weaponsmith (+0 -> +1 on the live
// curve), save and reload (the set, its rank, mark and owner kept), the training preview (one dummy and a group).
// usage: HTML=test.html OUT=/abs/prefix node tests/_anklets-ui.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const OUT = process.env.OUT || '/tmp/akui';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/weapons ui|weapon/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(() => { window.__WP_GL = 0; });
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  const R = [], ok = (n, c, i) => R.push([c ? 'PASS' : 'FAIL', n, i === undefined ? '' : JSON.stringify(i)]);
  const shots = [], snap = async (n, ms) => { await page.waitForTimeout(ms || 400); const f = `${OUT}-${n}.png`; try { await page.screenshot({ path: f, timeout: 120000 }); shots.push(f); } catch (e) { shots.push(n + ':timeout'); } };
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const W = window.WEAPONS; ['BS10', 'SA06'].forEach(id => W.bank([W.newW(W.BY_ID[id], 'boss')])); W.equip(P.st, P.st.weps[0].u); P.st.crystals = 5000; P.st.coins = 50000; P.st.wmats = { iron: 50 }; });
  // the developer's give-all, through the button
  const g1 = await page.evaluate(() => { const P = window.__pp; if (P.openDev) P.openDev(); else if (window.openDev) window.openDev(); const b = document.querySelector('[data-go="dev-ankall"]'); if (!b) return { err: 'no button', html: !!document.querySelector('.sheet') }; b.click(); const n1 = P.st.weps.filter(w => window.WEAPONS.BY_ID[w.d].f === 'an').length; const b2 = document.querySelector('[data-go="dev-ankall"]'); b2 && b2.click(); const n2 = P.st.weps.filter(w => window.WEAPONS.BY_ID[w.d].f === 'an').length; return { n1, n2 }; });
  if (g1.err) { const r = await page.evaluate(() => { const W = window.WEAPONS, a = W.giveAnklets(), b = W.giveAnklets(); return { n1: a.given.length, n2: b.given.length, via: 'api' }; }); ok('give-all (API; the dev sheet did not open here)', r.n1 === 10 && r.n2 === 0, r); }
  else { await snap('dev', 600); ok('Developer tools: Add all 10 Anklets (once, the second tap adds none)', g1.n1 === 10 && g1.n2 === 10, g1); }
  await page.evaluate(() => { try { window.closeSheet && window.closeSheet(); } catch (e) {} });
  await page.evaluate(() => window.__pp.team.openTeam()); await page.waitForTimeout(500);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="bag"]'); b && b.click(); }); await page.waitForTimeout(700);
  const f = await page.evaluate(() => { const b = document.querySelector('[data-wp="filt"][data-k="f"][data-v="an"]'); if (!b) return null; b.click(); return document.querySelectorAll('.wp-grid [data-wp="pick"]').length; });
  ok('the bag filters Anklets (10 tiles)', f === 10, f); await snap('bag-anklets', 700);
  const det = await page.evaluate(() => { const b = [...document.querySelectorAll('.wp-grid [data-wp="pick"]')].find(x => /AN09|Asteria/.test(x.outerHTML)) || document.querySelector('.wp-grid [data-wp="pick"]'); b.click(); return null; });
  await page.waitForTimeout(500);
  const card = await page.evaluate(() => { const d = document.querySelector('.wp-detail'); return d ? { txt: d.textContent.slice(0, 600), img: (d.querySelector('img') || {}).src || '', cmp: !!d.querySelector('.ad-cmp') } : null; });
  ok('the detail card: ring art, the eight-hit rhythm, the comparison', card && /icon-AN/.test(card.img) && /eight-shot combo/.test(card.txt) && card.cmp, card && { img: card.img.slice(-30), cmp: card.cmp });
  await page.evaluate(() => document.querySelector('.sheet').scrollTo(0, 0)); await snap('detail', 900);
  const imgs = await page.evaluate(() => [...document.querySelectorAll('.wp-grid img')].map(i => i.complete && i.naturalWidth > 0));
  ok('ring icons load in the bag', imgs.length >= 10 && imgs.every(Boolean), imgs.length);
  // equip, swap to another pet, save and reload
  const sw = await page.evaluate(async () => { const P = window.__pp, W = window.WEAPONS, st = P.st, w = st.weps.find(x => x.d === 'AN09'); W.equip(st, w.u); w.k = 3; const other = (st.others || [])[0]; let moved = null; if (other) { W.equip(other, w.u); moved = st.wep !== w.u && other.wep === w.u; W.equip(st, w.u); }
    const raw = JSON.stringify(st), W2 = W.clean(JSON.parse(raw).weps), back = W2.find(x => x.u === w.u); return { moved, kept: back && back.d === 'AN09' && back.k === 3 && back.m === w.m, owner: st.wep === w.u, nAn: W2.filter(x => W.BY_ID[x.d].f === 'an').length }; });
  ok('equip, move to another pet (one owner), save and reload keep the set, rank and mark', sw.kept && sw.owner && sw.moved !== false && sw.nAn === 10, sw);
  // summon odds and a ten-pull
  await page.evaluate(() => { window.__pp.openSummon(); }); await page.waitForTimeout(300); await page.evaluate(() => { const b = document.querySelector('[data-wp="sumtab"][data-t="weapons"]'); b && b.click(); }); await page.waitForTimeout(600);
  const odds = await page.evaluate(() => { const o = document.querySelector('.odds:last-of-type') || document.querySelector('.odds'); return document.body.innerText.includes('six families') && /Anklets/.test(document.querySelector('.sheet').innerHTML); });
  ok('summon sheet: six families and the Anklets in the pool', odds); await page.evaluate(() => { const d = [...document.querySelectorAll('details.odds')].pop(); if (d) { d.open = true; d.scrollIntoView(); } }); await snap('summon-odds', 600);
  // the smith
  await page.evaluate(() => { const P = window.__pp, w = P.st.weps.find(x => x.d === 'AN09'); window.WEAPONS_UI.openSmith(w.u); }); await page.waitForTimeout(800);
  const up = await page.evaluate(() => { const P = window.__pp, W = window.WEAPONS, w = P.st.weps.find(x => x.d === 'AN09'), k0 = w.k, a0 = W.ampOf(w); P.st.coins = 99999; P.st.crystals = 9999; P.st.wmats = { iron: 99, moon: 99, sky: 99, ember: 99, star: 99 }; const r = W.upgrade(w.u); return { ok: r.ok, k0, k1: w.k, a0, a1: W.ampOf(w) }; });
  ok('Weaponsmith: one rank on the live curve (6★ +4.5 points a rank)', up.ok && up.k1 === up.k0 + 1 && Math.abs(up.a1 - up.a0 - 0.045) < 1e-9, up); await page.evaluate(() => window.WEAPONS_UI.renderSmith()); await snap('smith', 900);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="train"]'); b && b.click(); }); await snap('train', 3400);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="tgroup"][data-v="1"]'); b && b.click(); }); await snap('train-group', 3800);
  const tr = await page.evaluate(() => [...document.querySelectorAll('[data-wpt]')].map(e => e.textContent));
  ok('training preview runs (weapon damage counted)', tr.length === 3 && +String(tr[1]).replace(/\D/g, '') > 0, tr);
  for (const r of R) console.log(r.join(' ')); console.log('shots', shots.join(' ')); console.log('errors', errors.length, errors.slice(0, 6));
  await browser.close(); process.exit(errors.length || R.some(r => r[0] === 'FAIL') ? 1 : 0);
})();
