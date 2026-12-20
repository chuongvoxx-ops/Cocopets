// v599 HG: the crown and witch-hat fit update (tools/headgear-fit/*.json, the kit's): the eight crowns now end at their front
// band and six witch hats (W01 W02 W03 W04 W06 W08) at their finished brim; Morgana's Hat (W05), Belladonna's Hat (W07) and
// the 16 tiaras and helms unchanged.
//   catalogue: the kit's rect / anchor / widthInHeads (and the hats' descriptions) merged for its 14 designs, matched by code
//              (hg_rook is C01 ...: the names agree); src is the kit's rect trimmed in height only, and its anchor the same
//              point on the sheet; the other 18 rows exactly as v593-v598 shipped them
//   atlas:     the 18 unchanged designs' cells in the PNG atlas pixel for pixel as before (hashes of v598's cells)
//   geometry:  on the five fixture pets and ~1200 others (stages 3, 5, 7 of 400 genomes): the art's lower edge at least 4 %
//              of the bare head width over every fully open eye, all across it; the middle of the band / brim no higher
//              than 3 % under the skull's top (the head meets it); its top over the skull's top; spans in the family range
//   flows:     try on (preview) / cancel / wear / take off / another pet / reload (a save loaded again) with the new pieces
//   sheets:    shots/hgfit599-<tag>-*.png: the 14 close up on the white, green and purple pets, on dark and light grounds,
//              GPU and 2D; at battle size (about 34 css px tall pets, DPR 2); turned and squashed (a jump)
// usage: node tests/_headgear-fit599.js [tag]   (tag 'before' in an older tree: only the sheets)
const L = require('./_headgear-lib.js');
const fs = require('fs'), path = require('path');
const tag = process.argv[2] || 'after', BEFORE = tag === 'before';
const IDS14 = ['C01', 'C02', 'C03', 'C04', 'C05', 'C06', 'C07', 'C08', 'W01', 'W02', 'W03', 'W04', 'W06', 'W08'];
/* the 18 unchanged designs as v593..v598 shipped them: [src, anchor, frame, wih] */
const KEEP = {"T01":[[20,127,407,200],[0.499,0.965],[12,71,232,114],0.68],"T02":[[455,121,422,205],[0.5,0.966],[268,71,232,113],0.72],"T03":[[891,137,436,190],[0.498,0.963],[524,77,232,101],0.7],"T04":[[1338,97,427,236],[0.5,0.928],[780,64,232,128],0.74],"T05":[[10,530,427,266],[0.499,0.974],[1036,55,232,145],0.7],"T06":[[447,477,437,333],[0.5,0.979],[1292,39,232,177],0.75],"T07":[[899,495,419,275],[0.5,0.975],[1548,52,232,152],0.72],"T08":[[1335,481,436,329],[0.499,0.979],[1804,40,232,175],0.77],"W05":[[0,447,448,397],[0.499,0.972],[1036,537,232,206],1.12],"W07":[[880,472,454,381],[0.496,0.982],[1548,542,232,195],1.12],"V01":[[38,98,375,285],[0.499,0.856],[12,808,232,176],0.96],"V02":[[436,35,454,348],[0.499,0.899],[268,807,232,178],1.08],"V03":[[887,46,444,337],[0.498,0.896],[524,808,232,176],1.08],"V04":[[1328,98,446,285],[0.502,0.888],[780,822,232,148],1.04],"V05":[[1,520,446,303],[0.498,0.815],[1036,817,232,158],1.1],"V06":[[449,466,430,367],[0.501,0.872],[1292,797,232,198],1.06],"V07":[[904,461,410,372],[0.499,0.879],[1548,791,232,210],1.0],"V08":[[1333,452,438,381],[0.5,0.942],[1804,795,232,202],1.16]};
/* FNV-1a of each unchanged cell's pixels (256 x 256, as the browser decodes v598's assets/headgear/headgear-atlas.png) */
const CELLS = require('./_headgear-fit599-cells.json');
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra).slice(0, 400) : '')); if (!ok) fails.push(what); };
  fs.mkdirSync(`${L.ROOT}/shots`, { recursive: true });
  const run = async (mode) => {
    const { browser, page, errors } = await L.launch({ dpr: 1, init: mode === 'gpu' ? 'window.__forcePetGL = 1' : 'window.__noPetGL = 1' });
    const seeds = await page.evaluate(L.PET_SEEDS_FN);
    await page.evaluate(`${L.SETUP_FN}(${JSON.stringify(seeds)})`);
    const sheet = async (name, petIdx, ids, opt) => {
      const url = await page.evaluate(async ([petIdx, ids, opt]) => {
        const P = window.__pp, st = P.st, all = [st, ...st.others], H = self.HEADGEAR;
        const pets = petIdx.map(i => all[i]), Ss = [];
        for (const p of pets) { const f = P.formOf(p), S = await P.loadSprites(f); S.rig = await P.loadRig(S.form); Ss.push(S); }
        const cell = opt.cell, cols = ids.length, lab = opt.labels === false ? 0 : 18, cv = document.createElement('canvas'); cv.width = cols * cell; cv.height = pets.length * cell * 1.1 + lab; const c = cv.getContext('2d');
        for (let pass = 0; pass < (opt.passes || 30); pass++) {   // (the GPU's layers are made over a few frames)
          c.fillStyle = opt.bg; c.fillRect(0, 0, cv.width, cv.height);
          Ss.forEach((S, r) => ids.forEach((id, j) => { const D = id ? H.BY_ID[id] : null; c.save(); const x = j * cell + cell / 2, y = r * cell * 1.1 + cell * (opt.foot || 0.98);
            try { P.drawPetSprite(c, x, y, cell * (opt.k || 0.36), { sprites: S, rig: true, hg: D, pose: Object.assign({ t: 1.2, walk: 0, moving: false }, opt.pose || {}), face: 'normal', sx: opt.sx || 1, sy: opt.sy || 1 }); } catch (e) { c.fillStyle = 'red'; c.fillText(String(e).slice(0, 40), x - 60, y); }
            c.restore(); if (r === 0 && lab) { c.fillStyle = opt.ink || '#fff'; c.font = '13px sans-serif'; c.fillText(id || 'none', j * cell + 6, cv.height - 5); } }));
          await new Promise(r => requestAnimationFrame(r));
        }
        if (opt.zoom) { const z = document.createElement('canvas'); z.width = cv.width * opt.zoom; z.height = cv.height * opt.zoom; const g = z.getContext('2d'); g.imageSmoothingEnabled = false; g.drawImage(cv, 0, 0, z.width, z.height); return z.toDataURL('image/png'); }
        return cv.toDataURL('image/png');
      }, [petIdx, ids, opt]);
      fs.writeFileSync(`${L.ROOT}/shots/hgfit599-${tag}-${mode}-${name}.png`, Buffer.from(url.split(',')[1], 'base64'));
    };
    const PETS = [0, 1, 3];   // white (Snowpip), green (Cloveslet), purple (Petalpip)
    const DARK = '#1b2333', LIGHT = '#eef1f5';
    for (const [bn, bg, ink] of [['dark', DARK, '#fff'], ['light', LIGHT, '#223']]) {
      await sheet(`close-crowns-${bn}`, PETS, [null, ...IDS14.slice(0, 8)], { cell: 260, k: 0.62, bg, ink });
      await sheet(`close-hats-${bn}`, PETS, [null, ...IDS14.slice(8)], { cell: 260, k: 0.62, bg, ink });
      // battle size: the pets about 34 css px tall at DPR 2 (68 px here), and the same sheet zoomed 3x to look at
      await sheet(`battle-${bn}`, PETS, IDS14, { cell: 100, k: 0.68, foot: 0.92, bg, ink, labels: false, passes: 20 });
      await sheet(`battle-${bn}-x3`, PETS, IDS14, { cell: 100, k: 0.68, foot: 0.92, bg, ink, labels: false, passes: 20, zoom: 3 });
    }
    if (mode === 'gpu') {
      await sheet('turned', PETS, IDS14, { cell: 150, bg: DARK, pose: { yaw: 0.5 } });
      await sheet('squash', PETS, IDS14, { cell: 150, bg: DARK, sx: 1.12, sy: 0.86 });
      await sheet('others18', [1], ['T01', 'T02', 'T03', 'T04', 'T05', 'T06', 'T07', 'T08', 'W05', 'W07', 'V01', 'V02', 'V03', 'V04', 'V05', 'V06', 'V07', 'V08'], { cell: 150, bg: DARK });
    }
    return { browser, page, errors };
  };
  // ---- 2D sheets first (their own page), then the GPU page carries the checks ----
  { const r = await run('2d'); check(!r.errors.length, '2D sheets drawn without page errors', r.errors.slice(0, 3)); await r.browser.close(); }
  const { browser, page, errors } = await run('gpu');
  if (!BEFORE) {
    // ---- the catalogue ----
    const kit = ['crowns', 'witch-hats'].flatMap(fn => JSON.parse(fs.readFileSync(path.join(L.ROOT, 'tools', 'headgear-fit', fn + '-update.json'), 'utf8')).updates);
    const cat = await page.evaluate(() => self.HEADGEAR.ITEMS.map(D => ({ id: D.id, name: D.name, desc: D.desc, src: D.src, anchor: D.anchor, frame: D.frame, wih: D.wih, fit: D.fit })));
    const by = Object.fromEntries(cat.map(D => [D.id, D]));
    check(kit.length === 14 && kit.every(u => IDS14.includes(u.code)), 'the kit updates exactly the 14 designs', kit.map(u => u.code));
    const bad = [];
    // (v601: the Rook Crown C01 and the Blue Quill Hat W04 were redrawn from the user's fitting room, from their own pictures:
    // they no longer come from this kit's sheet, so its values are checked for the other 12 here and theirs in _headgear-fit601.js)
    const V601 = JSON.parse(fs.readFileSync(path.join(L.ROOT, 'tools', 'headgear-fit', 'v601-extra.json'), 'utf8')).updates.map(u => u.code);
    for (const u of kit) { if (V601.includes(u.code)) continue; const D = by[u.code], f = D.fit;
      if (!f || f.kit !== u.id) { bad.push([u.code, 'no fit / wrong id']); continue; }
      if (D.name !== u.name) bad.push([u.code, 'name', D.name, u.name]);
      if (JSON.stringify(f.rect) !== JSON.stringify(u.rect) || JSON.stringify(f.anchor) !== JSON.stringify(u.anchor) || D.wih !== u.widthInHeads) bad.push([u.code, 'kit values']);
      if (u.description && D.desc !== u.description) bad.push([u.code, 'desc']);
      if (D.src[0] !== u.rect[0] || D.src[2] !== u.rect[2] || D.src[1] < u.rect[1] || D.src[1] + D.src[3] > u.rect[1] + u.rect[3]) bad.push([u.code, 'src not the kit rect trimmed in height']);
      const ys = D.src[1] + D.anchor[1] * D.src[3], yk = u.rect[1] + u.anchor[1] * u.rect[3], xs = D.src[0] + D.anchor[0] * D.src[2], xk = u.rect[0] + u.anchor[0] * u.rect[2];
      if (Math.abs(ys - yk) > 0.05 || Math.abs(xs - xk) > 0.05) bad.push([u.code, 'anchor moved', ys, yk]);
      if (!Array.isArray(f.lo) || f.lo.length !== 21) bad.push([u.code, 'lo']); }
    check(!bad.length, 'the kit\'s rect, anchor, widthInHeads (and the hats\' descriptions) merged by code; src = the rect trimmed in height, the anchor the same sheet point', bad);
    const moved = Object.entries(KEEP).filter(([id, v]) => { const D = by[id]; return !D || D.fit || JSON.stringify([D.src, D.anchor, D.frame, D.wih]) !== JSON.stringify(v); }).map(([id]) => id);
    check(!moved.length, 'the other 18 designs (Morgana\'s Hat and Belladonna\'s Hat among them) keep their rows', moved);
    // ---- the atlas: the 18 cells pixel for pixel ----
    const hs = await page.evaluate(async () => { const im = new Image(); im.src = 'assets/headgear/headgear-atlas.png'; await im.decode(); const cv = document.createElement('canvas'); cv.width = 2048; cv.height = 1024; const c = cv.getContext('2d'); c.drawImage(im, 0, 0);
      const out = {}; self.HEADGEAR.ITEMS.forEach((D, i) => { const fi = 'TCWV'.indexOf(D.id[0]), di = +D.id.slice(1) - 1, d = c.getImageData(di * 256, fi * 256, 256, 256).data; let h = 0x811c9dc5; for (let k = 0; k < d.length; k++) { h ^= d[k]; h = Math.imul(h, 0x01000193) >>> 0; } out[D.id] = h >>> 0; }); return out; });
    const cellBad = Object.keys(KEEP).filter(id => hs[id] !== CELLS[id]), cellNew = IDS14.filter(id => hs[id] === CELLS['old_' + id]);
    check(!cellBad.length, 'the 18 unchanged designs\' atlas cells (PNG) are pixel for pixel v598\'s', cellBad);
    check(!cellNew.length, 'the 14 updated designs\' cells all changed', cellNew);
    const ver = await page.evaluate(() => self.HEADGEAR.ATLAS_V);
    check(ver >= 599, 'the atlas\'s cache key is ?v=599 or later (v601: the two redrawn designs)', ver);
    // ---- the geometry ----
    const G = await page.evaluate((IDS14) => { const P = window.__pp, st = P.st, H = self.HEADGEAR, forms = [st, ...st.others].map(p => ({ n: p.name, f: P.formOf(p) }));
      for (let sd = 1; sd <= 400; sd++) { const R = P.mulberry32(sd * 7919 + 13), g = (sd % 2 ? P.summonGenome(6, R) : P.makeGenome(R)), line = P.evolveLine(g.form, 7, R); for (const k of [2, 4, 6]) if (line[k]) forms.push({ n: 'seed' + sd + '/' + k, f: line[k] }); }
      const ranges = { C: [0.69, 0.83], W: [1.07, 1.13] }, eye = [], flo = [], mid = [], top = [], span = [], gaps = { C: [], W: [] };
      for (const { n, f } of forms) { const A = H.anchor(f, 1);
        for (const id of IDS14) { const D = H.BY_ID[id], Q = H.place(D, A, {}), x0 = Q.x - Q.w / 2, y0 = Q.y - Q.h / 2;
          // (densely across each eye: the art's lower edge from its own profile)
          let worst = 1e9; for (const e of A.eyes) for (let j = 0; j <= 20; j++) { const u = (e[0] - e[2] + e[2] * j / 10 - x0) / Q.w, lo = H.lowAt(D, u); if (lo < 0) continue; worst = Math.min(worst, (e[1] - e[2] - (y0 + lo * Q.h)) / A.B); }
          // (where the eyes sit so near the skull's top that the band's middle is held at the floor, top + 3 %, the floor wins,
          // as v593's did: the eyes must still be clear, listed apart)
          const floored = Math.abs(Q.low - (A.top + A.B * 0.03)) < 1e-6;
          if (floored) { if (worst < 0) eye.push([n, id, +worst.toFixed(3), 'floored']); else flo.push([n, id, +worst.toFixed(3), +((A.eye - A.top) / A.B).toFixed(3)]); }
          else if (worst < 0.04 - 0.004) eye.push([n, id, +worst.toFixed(3)]);
          gaps[D.fam].push((A.eye - Q.low) / A.B);
          if (Q.low < A.top + A.B * 0.03 - 1e-6) mid.push([n, id, +((Q.low - A.top) / A.B).toFixed(3)]);
          if (!(Q.top < A.top)) top.push([n, id]);
          const s = Q.w / A.B, R = ranges[D.fam]; if (s < R[0] - 1e-9 || s > R[1] + 1e-9) span.push([n, id, s]); } }
      const q = (v, p) => { v = v.slice().sort((a, b) => a - b); return +v[Math.floor(p * (v.length - 1))].toFixed(3); };
      return { n: forms.length, eye, flo, mid, top, span, gapC: [q(gaps.C, 0.05), q(gaps.C, 0.5), q(gaps.C, 0.95)], gapW: [q(gaps.W, 0.05), q(gaps.W, 0.5), q(gaps.W, 0.95)] }; }, IDS14);
    console.log('forms', G.n, 'centre gap over the highest eye (B): crowns p5/p50/p95', G.gapC, 'hats', G.gapW);
    console.log('held at the floor (eyes within ~7 % of B of the skull\'s top; still clear):', new Set(G.flo.map(r => r[0])).size, 'forms', JSON.stringify(G.flo.slice(0, 3)));
    check(!G.eye.length, 'the art\'s lower edge at least 4 % of the head width over every fully open eye, all across it (every form)', G.eye.slice(0, 6));
    check(!G.mid.length, 'the middle of the band / brim never above 3 % under the skull\'s top (the forehead meets it)', G.mid.slice(0, 6));
    check(!G.top.length, 'every updated piece rises over the skull\'s top', G.top.slice(0, 6));
    check(!G.span.length, 'every span within its family\'s range', G.span.slice(0, 6));
    // ---- the flows: try on / cancel / wear / take off / another pet / reload ----
    const F = await page.evaluate(async () => { const P = window.__pp, st = P.st, H = self.HEADGEAR, out = {};
      st.freeTen = 1; const mk = (hg, r) => { const a = P.acc.rollAccessory(30, { t: 'necklace', r }); a.hg = hg; P.acc.accBank([a]); return a; };
      const a1 = mk('C01', 0), a2 = mk('W04', 2), a3 = mk('C08', 5);
      const lead = st, other = st.others[0], fL = P.formOf(lead), fO = P.formOf(other);
      out.before = H.ofForm(fL) ? H.ofForm(fL).id : null;
      H.preview(fL, 'W08'); out.preview = H.ofForm(fL) && H.ofForm(fL).id; H.preview(null); out.cancel = H.ofForm(fL) ? H.ofForm(fL).id : null;
      lead.acc.necklace = a1.u; H.preview(null); out.wear = H.ofForm(fL) && H.ofForm(fL).id;
      other.acc.necklace = a2.u; out.other = H.ofForm(fO) && H.ofForm(fO).id; out.leadStill = H.ofForm(fL) && H.ofForm(fL).id;
      lead.acc.necklace = a3.u; out.swap = H.ofForm(fL) && H.ofForm(fL).id;
      delete lead.acc.necklace; lead.acc.necklace = null; out.off = H.ofForm(fL) ? H.ofForm(fL).id : null;
      lead.acc.necklace = a3.u;
      // a reload: the save serialised and loaded again (as sanitize does at start-up)
      const raw = JSON.parse(JSON.stringify(P.serialize())), s = P.sanitize(raw);
      const pick = (S, u) => (S.accs || []).find(a => a.u === u);
      out.reload = [a1.u, a2.u, a3.u].map(u => { const a = pick(s, u); return a ? a.hg + '/' + a.r : null; });
      out.reloadWorn = [s.acc && s.acc.necklace === a3.u, ((s.others || [])[0] || {}).acc && s.others[0].acc.necklace === a2.u];
      out.names = [a1, a2, a3].map(a => H.name(a));
      return out; });
    check(F.preview === 'W08' && F.cancel === F.before, 'try on (preview) shows the piece; cancel goes back', F);
    check(F.wear === 'C01' && F.other === 'W04' && F.leadStill === 'C01' && F.swap === 'C08' && F.off === null, 'wear, another pet\'s own piece, switching pieces, take off', F);
    check(JSON.stringify(F.reload) === JSON.stringify(['C01/0', 'W04/2', 'C08/5']) && F.reloadWorn.every(Boolean), 'a reload keeps the designs, ranks and who wears them (no migration)', F.reload);
    check(JSON.stringify(F.names) === JSON.stringify(['Rook Crown', 'Blue Quill Hat', 'Cassiopeia Crown']), 'names kept', F.names);
  }
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log(fails.length ? `${fails.length} FAILED` : 'all ok');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(2); });
