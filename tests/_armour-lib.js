// Shared helpers for the wearable armour tests (v591 AR). The atlas is found at assets/armour/ beside test.html.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
async function launch(o) {
  o = o || {};
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: o.viewport || { width: 390, height: 844 }, deviceScaleFactor: o.dpr || 2, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  await page.goto('file://' + path.join(ROOT, o.html || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 20000 }); await page.waitForTimeout(400);
  return { browser, page, errors };
}
/* the three example pets: six-star Legendaries at Celestial (stage 7) with a crown, found by seed: a white one with
   dragon wings, a green one with angel (feathered) wings, a violet one with butterfly wings */
const PET_SEEDS_FN = `(() => {
  const P = window.__pp, want = { white: null, green: null, violet: null };
  for (let sd = 1; sd < 40000 && (!want.white || !want.green || !want.violet); sd++) {
    const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, 7, R), f = line[6], L = f.x && f.x.leg; if (!L) continue;
    const [h, s, l] = P.hex2hsl(f.pal.base);
    if (!want.white && L.w === 'dragon' && (s < 30 || l > 88) && l > 78) want.white = sd;
    else if (!want.green && L.w === 'angel' && h > 75 && h < 135 && s > 35 && l > 45 && l < 78) want.green = sd;
    else if (!want.violet && L.w === 'butterfly' && h > 245 && h < 290 && s > 30 && l > 45 && l < 78) want.violet = sd;
  }
  return want; })()`;
module.exports = { launch, ROOT, PET_SEEDS_FN, path };
/* a household of the three example pets (white lead), the armour test turned on, each wearing one design */
const SETUP_FN = `(async (seeds) => {
  const P = window.__pp; P.quickStart('Bot'); const st = P.st; st.lv10Eggs = 1; st.lv10Owed = 0; st.welcome = 0; st.freeTen = 0;
  const mk = (sd, name) => { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, 7, R); return { g, line, name }; };
  const W = mk(seeds.white, 'Snow'), Gr = mk(seeds.green, 'Fern'), V = mk(seeds.violet, 'Viola');
  st.forms = W.line; st.stage = 7; st.rarity = P.rarityOf(W.line[0]); st.name = 'Snow'; st.dna = W.g.dna; st.dlv = 30;
  [Gr, V].forEach(X => { const p = P.newPetFields(X.name, X.g); p.forms = X.line; p.stage = 7; p.rarity = P.rarityOf(X.line[0]); p.dlv = 30; st.others.push(p); });
  st.party = st.others.map(p => p.uid);
  const A = self.ARMOUR, r = A.enable();
  const id = d => st.arms.find(a => a.d === d).u;
  A.equip(st, id('armour_aegis')); A.equip(st.others[0], id('armour_seraph')); A.equip(st.others[1], id('armour_astraea'));
  await new Promise(res => A.ATLAS.onReady(res));
  await new Promise(res => setTimeout(res, 300)); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true;   // (the welcome gift, not part of these tests)
  return { r, arms: st.arms.length, worn: [st, ...st.others].map(p => p.acc.armour) };
})`;
module.exports.SETUP_FN = SETUP_FN;
