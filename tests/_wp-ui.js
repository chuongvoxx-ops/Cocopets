// (v561 WP) the weapon menus, captured: Pets & Team's Weapon slot, the bag, the Weapon Summon tab and its reveal, the Weaponsmith and
// its training preview. usage: HTML=test.html OUT=/abs/prefix [GL=1] node tests/_wp-ui.js
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
(async () => {
  const GL = process.env.GL === '1', OUT = process.env.OUT || '/tmp/wpui';
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] });
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' ' + (e.stack || '').split('\n').slice(1, 3).join(' '))); page.on('console', m => { if (/weapons ui|Weapon GL/i.test(m.text())) errors.push(m.text().slice(0, 300)); });
  await page.addInitScript(gl => { window.__WP_GL = gl ? 1 : 0; }, GL);
  await page.route(/googleapis|gstatic|accounts\.google/, r => r.abort());
  await page.goto('file://' + path.resolve(process.env.HTML || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 180000 }); await page.waitForTimeout(300);
  const shots = [], snap = async (n, ms) => { await page.waitForTimeout(ms || 400); const f = `${OUT}-${n}.png`; await page.screenshot({ path: f }); shots.push(f); };
  await page.evaluate(() => { const P = window.__pp; P.quickStart('Bot'); const W = window.WEAPONS; ['SA06', 'BS10', 'DD03', 'CL02', 'SP05', 'BS01'].forEach((id, i) => { const w = W.newW(W.BY_ID[id], i ? 'boss' : 'summon'); w.k = i * 2; W.bank([w]); }); W.equip(P.st, P.st.weps[0].u); P.st.crystals = 5000; P.st.coins = 20000; });
  await page.evaluate(() => window.__pp.team.openTeam()); await page.waitForTimeout(500);
  await page.evaluate(() => { const el = document.querySelector('.wp-row'); if (el) el.scrollIntoView({ block: 'center' }); }); await snap('team', 700);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="bag"]'); b && b.click(); }); await snap('bag', 900);
  await page.evaluate(() => { const b = document.querySelector('.wp-grid [data-wp="pick"]:nth-child(2)'); b && b.click(); }); await page.evaluate(() => document.querySelector('.sheet').scrollTo(0, 0)); await snap('bag2', 600);
  await page.evaluate(() => { window.__pp.openSummon(); }); await page.waitForTimeout(300); await page.evaluate(() => { const b = document.querySelector('[data-sm="tab"][data-t="weapons"]'); b && b.click(); }); await snap('summon', 900);
  await page.evaluate(() => { for (const q of ['[data-sm="ask"][data-n="10"]', '[data-sm="spend"]']) { const b = document.querySelector(q); b && b.click(); } }); await page.waitForTimeout(600);
  await page.evaluate(() => { const b = document.getElementById('gwBox'); b && b.click(); }); await snap('reveal', 3200);
  await page.evaluate(() => { const b = document.querySelector('[data-gw="done"]'); b && b.click(); });
  await page.evaluate(() => window.WEAPONS_UI.openSmith()); await snap('smith', 1200);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="train"]'); b && b.click(); }); await snap('train', 2600);
  await page.evaluate(() => { const b = document.querySelector('[data-wp="tgroup"][data-v="1"]'); b && b.click(); }); await snap('train-group', 3000);
  const st = await page.evaluate(() => ({ weps: window.__pp.st.weps.length, crystals: window.__pp.st.crystals, wpity: window.__pp.st.wpity }));
  console.log(JSON.stringify(st)); console.log('shots', shots.join(' ')); console.log('errors', errors.length, errors.slice(0, 6)); await browser.close(); process.exit(errors.length ? 1 : 0);
})();
