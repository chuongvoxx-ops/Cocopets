// Shared helpers for the wraparound armour tests (v596 AW). Atlases at assets/armour/ beside test.html.
const L = require('./_armour-lib.js');
/* the example pets of the brief: the three six-star Celestials (white dragon-winged, green angel-winged, violet butterfly
   "cub"), a pink bat-winged pet and a plain round baby, found by seed */
const PETS_FN = `(() => {
  const P = window.__pp, want = { white: null, green: null, violet: null, pink: null };
  for (let sd = 1; sd < 60000 && (!want.white || !want.green || !want.violet || !want.pink); sd++) {
    const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, 7, R), f = line[6], X = f.x || {}, Lg = X.leg; if (!Lg) continue;
    const [h, s, l] = P.hex2hsl(f.pal.base);
    if (!want.white && Lg.w === 'dragon' && (s < 30 || l > 88) && l > 78) want.white = sd;
    else if (!want.green && Lg.w === 'angel' && h > 75 && h < 135 && s > 35 && l > 45 && l < 78) want.green = sd;
    else if (!want.violet && Lg.w === 'butterfly' && h > 245 && h < 290 && s > 30 && l > 45 && l < 78) want.violet = sd;
  }
  for (let sd = 1; sd < 60000 && !want.pink; sd++) { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(5, R), line = P.evolveLine(g.form, 7, R), f = line[6], X = f.x || {};
    if (X.wings && X.wings.t === 'bat' && !X.leg) { const [h, s, l] = P.hex2hsl(f.pal.base); if ((h > 295 || h < 12) && s > 35 && l > 55) want.pink = sd; } }
  return want; })()`;
/* a household: the white pet leads; the others in the party; a plain round baby too. Nothing worn */
const HOUSE_FN = `(async (seeds) => {
  const P = window.__pp; P.quickStart('Bot'); const st = P.st; st.lv10Eggs = 1; st.lv10Owed = 0; st.welcome = 0; st.freeTen = 0;
  const mk = (sd, n) => { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(6, R), line = P.evolveLine(g.form, n || 7, R); return { g, line }; };
  const W = mk(seeds.white); st.forms = W.line; st.stage = 7; st.rarity = P.rarityOf(W.line[0]); st.name = 'Snow'; st.dna = W.g.dna; st.dlv = 30;
  const add = (sd, name, n) => { const X = mk(sd, n); const p = P.newPetFields(name, X.g); p.forms = X.line; p.stage = n || 7; p.rarity = P.rarityOf(X.line[0]); p.dlv = 30; st.others.push(p); return p; };
  add(seeds.green, 'Fern'); add(seeds.violet, 'Viola'); if (seeds.pink) { const X = (() => { const R = P.mulberry32(seeds.pink * 7919 + 13), g = P.summonGenome(5, R), line = P.evolveLine(g.form, 7, R); return { g, line }; })(); const p = P.newPetFields('Rosa', X.g); p.forms = X.line; p.stage = 7; p.rarity = P.rarityOf(X.line[0]); p.dlv = 30; st.others.push(p); }
  const R = P.mulberry32(777), g = P.summonGenome(1, R), line = P.evolveLine(g.form, 1, R), b = P.newPetFields('Bun', g); b.forms = line; b.stage = 1; b.rarity = P.rarityOf(line[0]); st.others.push(b);
  st.party = st.others.slice(0, 3).map(p => p.uid);
  await new Promise(res => setTimeout(res, 900)); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true;   // (the welcome gift, not part of these tests)
  return { pets: [st, ...st.others].map(p => p.name) };
})`;
/* draws each named pet wearing a design (or none) side by side into one canvas, on the GPU unless gl is false; returns a
   PNG data URL. o: { names, ids, h (pet height, css px), t, pose: { armL, armR, yaw }, bg } */
const GRID_FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], A30 = self.ARMOUR30, AR = self.ARMOUR;
  const ids = o.ids, names = o.names, h = o.h || 150, cellW = o.cellW || h * 1.25, cellH = o.cellH || h * 1.35, cols = o.cols || ids.length;
  for (const id of ids) { const D = id && AR.BY_ID[id]; if (D && D.wrap) await new Promise(r => A30.ATLAS.onReady(D.fam, r)); }
  const rows = names.length, cv = document.createElement('canvas'), dpr = 2; cv.width = cellW * cols * dpr; cv.height = cellH * rows * Math.ceil(ids.length / cols) * dpr;
  const c = cv.getContext('2d'); c.fillStyle = o.bg || '#2f5560'; c.fillRect(0, 0, cv.width, cv.height);
  window.__forcePetGL = o.gl === false ? 0 : 1; if (o.gl === false) window.__noPetGL = 1; else delete window.__noPetGL;
  const S = {}; for (const nm of names) { const p = pets.find(q => q.name === nm), f = P.formOf(p); const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); S[nm] = { sp, f }; }
  const draw = () => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = o.bg || '#2f5560'; c.fillRect(0, 0, cv.width, cv.height);
    names.forEach((nm, ri) => ids.forEach((id, ci) => { const X = S[nm], D = id ? AR.BY_ID[id] : null, col = ci % cols, row = ri * Math.ceil(ids.length / cols) + Math.floor(ci / cols);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); try { P.drawPetFull(c, (col + 0.5) * cellW, (row + 0.9) * cellH, h, { sprites: X.sp, form: X.f, t: o.t || 0.5, rig: true, circle: false, shadow: false, lights: false, arm: D || null, hg: o.hg !== undefined ? (o.hg ? self.HEADGEAR.BY_ID[o.hg] : null) : undefined, pose: o.pose || undefined, face: 'normal' }); } catch (e) { c.setTransform(1,0,0,1,0,0); c.fillStyle='red'; c.fillText(String(e && e.message).slice(0, 60), col * cellW * dpr + 4, row * cellH * dpr + 14); } })); };
  for (let i = 0; i < (o.frames || 24); i++) { draw(); await new Promise(r => requestAnimationFrame(r)); if (o.wait) await new Promise(r => setTimeout(r, o.wait)); }
  draw();
  return cv.toDataURL('image/png');
})`;
const fs = require('fs');
async function saveData(url, file) { fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); }
module.exports = { ...L, PETS_FN, HOUSE_FN, GRID_FN, saveData };
