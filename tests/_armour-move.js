// v591 AR: the armour through movement in a Tower fight (keyboard: run right and left, jump, dodge, attack, then swap
// to the next pet with W), a strip of frames; and the town with the team. usage: node tests/_armour-move.js
//   -> shots/armour-move-strip.png, shots/armour-town.png
const L = require('./_armour-lib.js');
(async () => {
  const { browser, page, errors } = await L.launch({ viewport: { width: 390, height: 844 }, dpr: 2 });
  const seeds = await page.evaluate(L.PET_SEEDS_FN);
  await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
  await page.evaluate(() => { const P = window.__pp; P.closeSheet(); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true; });
  await page.waitForTimeout(2500); await page.screenshot({ path: `${L.ROOT}/shots/armour-town.png` });
  await page.evaluate(() => { const P = window.__pp; P.switchPet(P.st.others.findIndex(p => p.name === 'Viola')); const st = P.st; st.unlockAll = true; st.dun.best = 30; st.energy = 100; st.dun.god = true; P.openMap(); P.dun.setMapTab('dungeon', true); P.dun.startDungeon(12, 4242); });
  await page.waitForFunction(() => window.__pp.arc.state === 'play' || window.__pp.arc.state === 'ready', null, { timeout: 120000 }); await page.evaluate(() => { if (window.__pp.arc.state === 'ready') window.__pp.beginPlay(); });
  await page.waitForFunction(() => window.__pp.arc.game && window.__pp.arc.game._dbg && window.__pp.arc.game._dbg.g.intro <= 0, null, { timeout: 60000 });
  await page.waitForTimeout(1500);
  const frames = [], labels = [];
  const grab = async lab => { const D = await page.evaluate(() => { const D = window.__pp.arc.game._dbg; return { x: D.me.x, y: D.me.y }; }); frames.push(await page.screenshot({ clip: { x: 105, y: 290, width: 180, height: 220 } })); labels.push(lab + ` ${D.x.toFixed(1)},${D.y.toFixed(1)}`); };
  await grab('idle');
  await page.keyboard.down('ArrowRight'); for (let i = 0; i < 3; i++) { await page.waitForTimeout(220); await grab('run right'); } await page.keyboard.up('ArrowRight');
  await page.keyboard.down('ArrowLeft'); for (let i = 0; i < 3; i++) { await page.waitForTimeout(220); await grab('run left'); } await page.keyboard.up('ArrowLeft');
  await page.keyboard.press(' '); await page.waitForTimeout(160); await grab('jump'); await page.waitForTimeout(200); await grab('jump');
  await page.keyboard.press('Shift'); await page.waitForTimeout(120); await grab('dodge');
  for (let i = 0; i < 2; i++) { await page.keyboard.down('f'); await page.waitForTimeout(250); await grab('attack'); await page.keyboard.up('f'); }
  await page.evaluate(() => { const D = window.__pp.arc.game._dbg; D.me.hurtT = 0.6; });
  await page.keyboard.press('w'); await page.waitForTimeout(900); await grab('swap'); await page.waitForTimeout(500); await grab('swapped');
  const who = await page.evaluate(() => { const D = window.__pp.arc.game._dbg; return D.party.map(m => m.p.name); });
  require('fs').writeFileSync('/tmp/armour-move-frames.json', JSON.stringify({ frames: frames.map(b => b.toString('base64')), labels }));
  console.log(JSON.stringify({ labels, who, errors: errors.slice(0, 3) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
