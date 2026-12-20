// v601: the Rook Crown (C01) and the Blue Quill Hat (W04) as the user's fitting room (the Armour II kit's 32-headgear
// catalogue) defines them, each from its own picture (tools/headgear-fit/v601-extra.json, tools/headgear-pack.py --extra).
//   catalogue: the same ids, names and ranks; the fitting room's description, width in heads, rect and anchor (kept in fit);
//              src the picture's design (its full width, its height trimmed), its anchor the fitting room's carried into
//              the picture (the rectangle as wide as the design and centred on it): C01 at y 702.3, W04 at 963.9
//   atlas:     the other 30 cells pixel for pixel v599's (tests/_headgear-fit601-cells.json: hashes of v599's cells as the
//              browser decodes them); C01 and W04 the new pictures; the cache key ?v=601
//   owners:    an owned C01 and W04 keep their item ids, owners, ranks and rolls through a save and a load
//   geometry:  on the fixture pets and 1200 others, each new design's lower edge clear of every open eye (4 % of the head),
//              its middle meeting the head, its top over the skull (the v599 rules)
//   captures:  shots/hgfit601-<tag>.png: both on the white, green and violet pets close up (GPU and 2D) and at battle size.
// usage: node tests/_headgear-fit601.js [tag] [html]   (tag 'before' with the v600 build's test.html: only the captures)
const L = require('./_headgear-lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'after', BEFORE = tag === 'before', HTML = process.argv[3] ? path.relative(L.ROOT, path.resolve(process.argv[3])) : 'test.html';
const CELLS = require('./_headgear-fit601-cells.json');
const PICY = { C01: 702.3, W04: 963.9 };
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); if (!ok) fails.push(what); };
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true });
  for (const mode of ['gpu', '2d']) {
    const { browser, page, errors } = await L.launch({ dpr: 1, html: HTML, init: mode === 'gpu' ? 'window.__forcePetGL = 1' : 'window.__noPetGL = 1' });
    const seeds = await page.evaluate(L.PET_SEEDS_FN); await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
    const url = await page.evaluate(async () => {
      const P = window.__pp, st = P.st, all = [st, ...st.others], H = self.HEADGEAR, pets = [0, 1, 3].map(i => all[i]), Ss = [];
      for (const p of pets) { const f = P.formOf(p), S = await P.loadSprites(f); S.rig = await P.loadRig(S.form); Ss.push(S); }
      const ids = [null, 'C01', 'W04', 'C02', 'W01'], big = 230, small = 70, cv = document.createElement('canvas'); cv.width = ids.length * big; cv.height = pets.length * big * 1.1 + small * 1.3 + 20; const c = cv.getContext('2d');
      for (let pass = 0; pass < 30; pass++) { c.fillStyle = '#2f4a55'; c.fillRect(0, 0, cv.width, cv.height);
        Ss.forEach((S, r) => ids.forEach((id, j) => { const D = id ? H.BY_ID[id] : null;
          P.drawPetSprite(c, j * big + big / 2, r * big * 1.1 + big * 0.98, big * 0.62, { sprites: S, rig: true, hg: D, pose: { t: 1.2, walk: 0, moving: false }, face: 'normal' });
          P.drawPetSprite(c, (r * ids.length + j) * small * 0.75 + small / 2, pets.length * big * 1.1 + small * 1.2, small * 0.62, { sprites: S, rig: true, hg: D, pose: { t: 1.2, walk: 0, moving: false }, face: 'normal' }); }));
        c.fillStyle = '#fff'; c.font = '14px sans-serif'; ids.forEach((id, j) => c.fillText(id || 'none', j * big + 6, 16));
        await new Promise(r => requestAnimationFrame(r)); }
      return cv.toDataURL('image/png'); });
    fs.writeFileSync(`${L.ROOT}/shots/hgfit601-${tag}-${mode}.png`, Buffer.from(url.split(',')[1], 'base64'));
    check(!errors.length, `${mode}: captures drawn without page errors`, errors.slice(0, 3));
    if (BEFORE || mode !== 'gpu') { await browser.close(); continue; }
    // ---- the catalogue ----
    const X = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'tools', 'headgear-fit', 'v601-extra.json'), 'utf8')).updates;
    const cat = await page.evaluate(() => self.HEADGEAR.ITEMS.map(D => ({ id: D.id, name: D.name, r: D.r, desc: D.desc, src: D.src, anchor: D.anchor, frame: D.frame, wih: D.wih, fit: D.fit })));
    const by = Object.fromEntries(cat.map(D => [D.id, D])), bad = [];
    const was = { C01: ['Rook Crown', 0], W04: ['Blue Quill Hat', 2] };
    for (const u of X) { const D = by[u.code], f = D.fit || {};
      if (D.name !== u.name || D.name !== was[u.code][0] || D.r !== was[u.code][1]) bad.push([u.code, 'name/rank']);
      if (D.desc !== u.description || D.wih !== u.widthInHeads || f.kit !== u.id || JSON.stringify(f.rect) !== JSON.stringify(u.rect) || JSON.stringify(f.anchor) !== JSON.stringify(u.anchor)) bad.push([u.code, 'fitting-room values']);
      const y = D.src[1] + D.anchor[1] * D.src[3]; if (Math.abs(y - PICY[u.code]) > 0.6 || D.anchor[0] !== 0.5) bad.push([u.code, 'anchor', y]);
      if (Math.abs(D.frame[3] / D.frame[2] - D.src[3] / D.src[2]) > 0.01 || Math.max(D.frame[2], D.frame[3]) !== 232) bad.push([u.code, 'frame aspect / size', D.frame]);
      const fi = 'TCWV'.indexOf(u.code[0]), di = +u.code.slice(1) - 1; if (D.frame[0] < di * 256 || D.frame[0] + D.frame[2] > di * 256 + 256 || D.frame[1] < fi * 256 || D.frame[1] + D.frame[3] > fi * 256 + 256) bad.push([u.code, 'not in its cell']);
      if (!Array.isArray(f.lo) || f.lo.length !== 21) bad.push([u.code, 'lo']); }
    check(X.length === 2 && !bad.length, 'C01 and W04: the fitting room\'s description, width, rect and anchor; the same ids, names and ranks; the anchor carried into the picture', bad);
    // ---- the atlas ----
    const hs = await page.evaluate(async () => { const im = new Image(); im.src = 'assets/headgear/headgear-atlas.png'; await im.decode(); const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
      const out = {}; for (let fi = 0; fi < 4; fi++) for (let di = 0; di < 8; di++) { const d = c.getImageData(di * 256, fi * 256, 256, 256).data; let h = 0x811c9dc5; for (let k = 0; k < d.length; k++) { h ^= d[k]; h = Math.imul(h, 0x01000193) >>> 0; } out['TCWV'[fi] + '0' + (di + 1)] = h >>> 0; } return out; });
    const same = Object.keys(CELLS.v599).filter(k => k !== 'C01' && k !== 'W04' && hs[k] !== CELLS.v599[k]);
    check(!same.length, 'the other 30 cells pixel for pixel v599\'s', same);
    check(hs.C01 === CELLS.v601.C01 && hs.W04 === CELLS.v601.W04 && hs.C01 !== CELLS.v599.C01 && hs.W04 !== CELLS.v599.W04, 'C01 and W04 cells: the new pictures');
    const ver = await page.evaluate(() => [self.HEADGEAR.ATLAS_V, [(self.HEADGEAR.ATLAS.img || {}).src || '']]);
    check(ver[0] === 601 && ver[1].some(n => /\?v=601/.test(n)), 'the atlas\'s cache key is ?v=601', ver);
    // ---- owners: an owned C01 and W04 through a save and a load ----
    const own = await page.evaluate(() => { const P = window.__pp, st = P.st, A = P.acc;
      const mk = d => { const a = A.rollAccessory(30, { t: 'necklace', r: 2 }); a.hg = d; return a; }, a1 = mk('C01'), a2 = mk('W04'); A.accBank([a1, a2]); st.acc.necklace = a1.u; st.others[0].acc.necklace = a2.u;
      const s1 = JSON.stringify(P.serialize()), m = P.sanitize(JSON.parse(s1)), b1 = m.accs.find(a => a.u === a1.u), b2 = m.accs.find(a => a.u === a2.u);
      return { ok: !!b1 && !!b2 && b1.hg === 'C01' && b2.hg === 'W04' && JSON.stringify(b1.s) === JSON.stringify(a1.s) && b1.r === a1.r && m.acc.necklace === a1.u && m.others[0].acc.necklace === a2.u,
        again: JSON.stringify(P.sanitize(JSON.parse(JSON.stringify(m))).accs) === JSON.stringify(m.accs) }; });
    check(own.ok && own.again, 'an owned C01 and W04 keep their ids, owners, ranks and rolls through a save and a load (twice)', own);
    // ---- geometry: the v599 rules for the two ----
    const G = await page.evaluate(() => { const P = window.__pp, st = P.st, H = self.HEADGEAR, forms = [st, ...st.others].map(p => ({ n: p.name, f: P.formOf(p) })), bad = [];
      for (let sd = 1; sd <= 400; sd++) { const R = P.mulberry32(sd * 7919 + 13), g = (sd % 2 ? P.summonGenome(6, R) : P.makeGenome(R)), line = P.evolveLine(g.form, 7, R); for (const k of [2, 4, 6]) if (line[k]) forms.push({ n: 'seed' + sd + '/' + k, f: line[k] }); }
      let n = 0; for (const { n: nm, f } of forms) { const A = H.anchor(f, 1); for (const id of ['C01', 'W04']) { const D = H.BY_ID[id], Q = H.place(D, A, {}), x0 = Q.x - Q.w / 2, y0 = Q.y - Q.h / 2; n++;
        let worst = 1e9; for (const e of A.eyes) for (let j = 0; j <= 20; j++) { const u = (e[0] - e[2] + e[2] * j / 10 - x0) / Q.w, lo = H.lowAt(D, u); if (lo < 0) continue; worst = Math.min(worst, (e[1] - e[2] - (y0 + lo * Q.h)) / A.B); }
        const floored = Math.abs(Q.low - (A.top + A.B * 0.03)) < 1e-6;
        if (floored ? worst < 0 : worst < 0.04 - 0.004) bad.push([nm, id, 'eye', +worst.toFixed(3)]);
        if (Q.low < A.top + A.B * 0.03 - 1e-6) bad.push([nm, id, 'middle over the head']);
        if (!(Q.top < A.top)) bad.push([nm, id, 'top']); } }
      return { n, bad: bad.length, ex: bad.slice(0, 4) }; });
    check(G.n > 2000 && G.bad === 0, 'the two clear every open eye by 4 % of the head and rise over the skull (fixtures and ~1200 forms)', G);
    check(!errors.length, 'page errors', errors.slice(0, 3));
    await browser.close();
  }
  console.log(fails.length ? 'FAIL\n - ' + fails.join('\n - ') : (BEFORE ? 'captured before' : 'PASS headgear-fit601'));
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
