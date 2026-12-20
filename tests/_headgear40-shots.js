// v603 HG2 (Headgears II): captures for review (not assertions). usage: node tests/_headgear40-shots.js [part]
//   all:    shots/hg40-all-<pet>-{gpu,2d}.png: all 40 on the white dragon (Snow), the green winged pet (Fern), the violet cub
//           (Viola), the pink bat-winged pet (Rosa) and the plain round baby (Bun); GPU on a dark ground, 2D on a bright one
//   close:  shots/hg40-close-<pet>-{gpu,2d}.png: Oni Kabuto, Kitsune Crest and Orrery Hat close up (and the bare pet)
//   battle: shots/hg40-battle-{gpu,2d}.png: eight pieces on the three pets at battle size, bright and dark rows
//   mixed:  shots/hg40-mixed-{gpu,2d}.png: each pet with Armour II outfits and headgears (paired and not)
const L = require('./_headgear40-lib.js'), fs = require('fs');
(async () => {
  const part = process.argv[2] || 'all';
  const { browser, page, errors } = await L.launch();
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true });
  const seeds = await page.evaluate(L.PETS_FN);
  await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const grid = async (o, file) => { const url = await page.evaluate(`${L.HGRID_FN}(${JSON.stringify(o)})`); fs.writeFileSync(`${L.ROOT}/shots/${file}`, Buffer.from(url.split(',')[1], 'base64')); console.log('wrote shots/' + file); };
  const ids = await page.evaluate(() => self.HEADGEAR.ITEMS40.map(D => D.id));
  const PETS = { Snow: 'snow', Fern: 'fern', Viola: 'viola', Rosa: 'rosa', Bun: 'bun' };
  if (part === 'all') for (const nm of (process.argv[3] ? process.argv[3].split(',') : Object.keys(PETS))) {
    await grid({ names: [nm], ids, cols: 10, h: 92, cellW: 118, cellH: 172, bg: ['#22303a', '#3b2a44'] }, `hg40-all-${PETS[nm]}-gpu.png`);
    await grid({ names: [nm], ids, cols: 10, h: 92, cellW: 118, cellH: 172, bg: ['#f4efe2', '#cfe8f0'], gl: false, frames: 4 }, `hg40-all-${PETS[nm]}-2d.png`);
  }
  if (part === 'close') { const S = [null, 'hg_oni_kabuto', 'hg_kitsune_crest', 'hg_orrery_hat'];
    for (const nm of ['Snow', 'Fern', 'Viola']) { await grid({ names: [nm], ids: S, h: 220, cellW: 330, cellH: 400, bg: '#2a3440' }, `hg40-close-${PETS[nm]}-gpu.png`); await grid({ names: [nm], ids: S, h: 220, cellW: 330, cellH: 400, bg: '#efe8d8', gl: false, frames: 4 }, `hg40-close-${PETS[nm]}-2d.png`); } }
  if (part === 'battle') { const S = [null, 'hg_oni_kabuto', 'hg_kitsune_crest', 'hg_orrery_hat', 'hg_jackal_headdress', 'hg_glacier_crown', 'hg_lotus_circlet', 'hg_bamboo_kasa', 'C02'];
    await grid({ names: ['Snow', 'Fern', 'Viola'], ids: S, h: 34, cellW: 54, cellH: 64, bg: ['#20262e', '#e9f1e4', '#5b6d3a'], label: false }, 'hg40-battle-gpu.png');
    await grid({ names: ['Snow', 'Fern', 'Viola'], ids: S, h: 34, cellW: 54, cellH: 64, bg: ['#20262e', '#e9f1e4', '#5b6d3a'], label: false, gl: false, frames: 4 }, 'hg40-battle-2d.png'); }
  if (part === 'mixed') {
    for (const [arm, S] of [['armour_nine_tails', ['hg_kitsune_crest', 'hg_oni_kabuto', 'T05']], ['armour_grand_orrery', ['hg_orrery_hat', 'hg_aurora_hat', 'W08']], ['armour_anubis', ['hg_jackal_headdress', 'hg_phoenix_diadem', 'V08']]]) {
      const k = arm.replace('armour_', '');
      await grid({ names: ['Snow', 'Fern', 'Viola'], ids: S, arm, h: 150, cellW: 190, cellH: 250, bg: ['#2a3440', '#efe8d8', '#2a3440'] }, `hg40-mixed-${k}-gpu.png`);
      await grid({ names: ['Snow', 'Fern', 'Viola'], ids: S, arm, h: 150, cellW: 190, cellH: 250, bg: ['#efe8d8', '#2a3440', '#efe8d8'], gl: false, frames: 4 }, `hg40-mixed-${k}-2d.png`); } }
  console.log(JSON.stringify({ part, errors: errors.slice(0, 4) }));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
