// Shared helpers for the headgear tests (v593 HG). The atlas is found at assets/headgear/ beside test.html.
const { chromium } = require('/opt/npm-tools/node_modules/playwright');
const path = require('path');
const ROOT = path.resolve(__dirname, '..');
async function launch(o) {
  o = o || {};
  const browser = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium-1194/chrome-linux/chrome', args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--allow-file-access-from-files'] });
  const page = await browser.newPage({ viewport: o.viewport || { width: 390, height: 844 }, deviceScaleFactor: o.dpr || 2, hasTouch: true });
  const errors = []; page.on('pageerror', e => errors.push(e.message + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' ')));
  if (o.init) await page.addInitScript(o.init);
  await page.goto('file://' + path.join(ROOT, o.html || 'test.html'));
  await page.waitForFunction(() => window.__pp, null, { timeout: 20000 }); await page.waitForTimeout(400);
  return { browser, page, errors };
}
/* the example pets, found by seed: six-star Legendaries at Celestial (winged: a white dragon-winged one, a green angel-winged
   one, a pink one, a purple butterfly-winged one) and a plain (not Legendary) grown-up pet */
const PET_SEEDS_FN = `(() => {
  const P = window.__pp, want = { white: null, green: null, pink: null, violet: null, plain: null };
  for (let sd = 1; sd < 40000 && Object.values(want).some(v => !v); sd++) {
    const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, 7, R), f = line[6], L = f.x && f.x.leg; if (!L) continue;
    const [h, s, l] = P.hex2hsl(f.pal.base);
    if (!want.white && L.w === 'dragon' && (s < 30 || l > 88) && l > 78) want.white = sd;
    else if (!want.green && L.w === 'angel' && h > 75 && h < 135 && s > 35 && l > 45 && l < 78) want.green = sd;
    else if (!want.pink && h > 315 && h < 350 && s > 35 && l > 55 && l < 85) want.pink = sd;
    else if (!want.violet && L.w === 'butterfly' && h > 245 && h < 290 && s > 30 && l > 45 && l < 78) want.violet = sd;
  }
  for (let sd = 1; sd < 4000 && !want.plain; sd++) { const R = P.mulberry32(sd * 104729 + 7), g = P.makeGenome(R), line = P.evolveLine(g.form, 4, R), f = line[3]; if (f && !(f.x && f.x.gold) && !(f.wings && f.wings.t && f.wings.t !== 'none')) want.plain = sd; }
  return want; })()`;
/* a household: the pets above (white lead, then green, pink, violet, plain), names from the brief's screenshots */
const SETUP_FN = `(async (seeds) => {
  const P = window.__pp; P.quickStart('Bot'); const st = P.st; st.lv10Eggs = 1; st.lv10Owed = 0; st.welcome = 0; st.freeTen = 0;
  const mk = (sd, name) => { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, 7, R); return { g, line, name }; };
  const W = mk(seeds.white, 'Snowpip'), list = [mk(seeds.green, 'Cloveslet'), mk(seeds.pink, 'Petallet'), mk(seeds.violet, 'Petalpip')];
  st.forms = W.line; st.stage = 7; st.rarity = P.rarityOf(W.line[0]); st.name = 'Snowpip'; st.dna = W.g.dna; st.dlv = 30;
  list.forEach(X => { const p = P.newPetFields(X.name, X.g); p.forms = X.line; p.stage = 7; p.rarity = P.rarityOf(X.line[0]); p.dlv = 30; st.others.push(p); });
  { const R = P.mulberry32(seeds.plain * 104729 + 7), g = P.makeGenome(R), line = P.evolveLine(g.form, 4, R), p = P.newPetFields('Plum', g); p.forms = line.slice(0, 4); p.stage = 4; p.rarity = P.rarityOf(line[0]); p.dlv = 20; st.others.push(p); }
  st.party = st.others.slice(0, 3).map(p => p.uid);
  await new Promise(res => self.HEADGEAR.ATLAS.onReady(res));
  await new Promise(res => setTimeout(res, 300)); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true;
  return { pets: [st, ...st.others].map(p => p.name) };
})`;
module.exports = { launch, ROOT, PET_SEEDS_FN, SETUP_FN, path };
