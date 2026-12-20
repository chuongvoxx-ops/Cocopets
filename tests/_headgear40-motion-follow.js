// v605: the forty follow the head through a moving pet exactly as the original 32 do, on the GPU (PetGL hgLay) and on the 2D
// fallback (12-arcade hgRig2D), drawn the way the town, the Tower and the menus draw a pet (drawPetFull, its rig, the GPU when it
// can): rest, a walk (bob and footfall squash), a jump (up, apex), the landing squash, a dodge (lean and slide), a hit (recoil and
// the hurt face) and a turn (yaw). Each piece is found by drawing the same frame with and without it (its pixels: the difference)
// and tracked by its centre: in every frame but the turns, each piece's centre is where the whole-pet transform (bob, jump, squash,
// lean, slide) takes its resting centre, less what the original Coco Crown (C02) shows in the same frame (on the GPU a walking pet
// also eases into a little turn): rigid pieces within 2 px, swaying ones within 3 px (their few degrees), while the frames move them
// up to ~60 px; on the turns each piece narrows and slides round with the face, as the originals.
// It also writes the captures (contact sheets, GPU and 2D, and a walk-and-jump GIF of each) to OUT (default /home/claude/work/hgmove).
// usage: node tests/_headgear40-motion-follow.js   (env PET=Fern, OUT=dir, GIF=0 to skip the GIFs)
const L = require('./_headgear40-lib.js'), fs = require('fs'), path = require('path'), { execFileSync } = require('child_process');
const OUT = process.env.OUT || '/home/claude/work/hgmove'; fs.mkdirSync(OUT, { recursive: true });
const IDS = ['W01', 'W05', 'C02', 'T07', 'V08', 'hg_holly_nightcap', 'hg_kitsune_crest', 'hg_jesters_bells', 'hg_acorn_beret', 'hg_clockmakers_top_hat', 'hg_kraken_crown', 'hg_oni_kabuto', 'hg_rose_window_tiara'];
const FRAMES = [
  ['rest', {}], ['walk 1', { moving: true, walk: 0.6 }], ['walk 2', { moving: true, walk: 1.57 }], ['walk 3', { moving: true, walk: 2.6 }],
  ['jump up', { z: 34, sx: 0.93, sy: 1.08 }], ['apex', { z: 62 }], ['landing', { sx: 1.16, sy: 0.84 }], ['dodge', { rot: 0.3, dx: 14 }],
  ['hit', { rot: -0.16, dx: -9, face: 'hurt' }], ['turn', { yaw: 0.5 }], ['turn back', { yaw: -0.45 }]];
const FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], H = self.HEADGEAR;
  for (const id of o.ids) { const D = H.BY_ID[id]; await new Promise(r => D.tex ? H.ATLAS40.onReady(D.tex, r) : H.ATLAS.onReady(r)); }
  window.__forcePetGL = o.gl ? 1 : 0; if (o.gl) delete window.__noPetGL; else window.__noPetGL = 1;
  const p = pets.find(q => q.name === o.pet), f = P.formOf(p), sp = await P.loadSprites(f); sp.rig = await P.loadRig(f);
  const CW = 240, CH = 330, h = 150, cv = document.createElement('canvas'); cv.width = CW; cv.height = CH; const c = cv.getContext('2d', { willReadFrequently: true });
  const draw = (id, fr, t) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = '#2f5560'; c.fillRect(0, 0, CW, CH);
    const pose = fr.yaw != null ? { walk: 0, moving: false, t, yaw: fr.yaw, wingPh: 0, wingAmp: 8 } : undefined;
    P.drawPetFull(c, CW / 2 + (fr.dx || 0), CH - 24, h, { sprites: sp, form: f, t, rig: true, circle: false, shadow: false, lights: false, float: false, hg: id ? H.BY_ID[id] : null,
      moving: !!fr.moving, walk: fr.walk || 0, z: fr.z || 0, sx: fr.sx, sy: fr.sy, rot: fr.rot || 0, face: fr.face || 'normal', pose, breathe: false }); };
  const wait = () => new Promise(r => requestAnimationFrame(r));
  // (warm up: the layers, the turned rig (2D), the textures)
  for (let i = 0; i < 40; i++) { for (const id of [null, ...o.ids]) for (const fr of [{}, { yaw: 0.5 }, { yaw: -0.45 }]) draw(id, fr, 0.5); await wait(); }
  const res = {}, sheet = document.createElement('canvas'), SW = 120, SH = 165; sheet.width = SW * (o.ids.length + 1) * 2; sheet.height = SH * o.frames.length * 2 + 40; const sc = sheet.getContext('2d');
  sc.fillStyle = '#1d3a41'; sc.fillRect(0, 0, sheet.width, sheet.height); sc.font = '600 15px sans-serif'; sc.fillStyle = '#fff';
  o.ids.forEach((id, k) => { const D = H.BY_ID[id]; sc.save(); sc.translate((k + 1) * SW * 2 + 6, 30); sc.fillText((D.code || D.id) + ' ' + (D.kit40 ? D.mo : D.fam === 'W' ? 'witch' : 'rigid'), 0, 0); sc.restore(); });
  for (const [fi, [nm, fr]] of o.frames.entries()) { const t = 0.5 + fi * 0.43;
    for (let w = 0; w < o.settle; w++) { draw(null, fr, t); await wait(); } draw(null, fr, t); const base = c.getImageData(0, 0, CW, CH).data;
    sc.save(); sc.font = '600 15px sans-serif'; sc.fillStyle = '#fff'; sc.fillText(nm, 8, 40 + fi * SH * 2 + 24); sc.restore();
    for (const [k, id] of o.ids.entries()) { for (let w = 0; w < o.settle; w++) { draw(id, fr, t); await wait(); } draw(id, fr, t); const d = c.getImageData(0, 0, CW, CH).data;
      sc.drawImage(cv, 0, 0, CW, CH, (k + 1) * SW * 2, 40 + fi * SH * 2, SW * 2, SH * 2);
      // the piece's pixels; its centre line (mean x), its contact point (the lowest of its pixels within 3 px of that line, by row),
      // its tilt (a line fitted through each row's middle over its lower half), its bounding box
      let n = 0, sx = 0, sy = 0, x0 = 1e9, y0 = 1e9, x1 = -1, y1 = -1; const rows = new Map();
      for (let y = 0; y < CH; y++) for (let x = 0; x < CW; x++) { const i = (y * CW + x) * 4; if (Math.abs(d[i] - base[i]) + Math.abs(d[i + 1] - base[i + 1]) + Math.abs(d[i + 2] - base[i + 2]) > 60) {
        n++; sx += x; sy += y; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; let R = rows.get(y); if (!R) rows.set(y, R = [x, x]); else { if (x < R[0]) R[0] = x; if (x > R[1]) R[1] = x; } } }
      const mx = sx / Math.max(1, n); let cy = -1;
      for (let y = CH - 1; y >= 0 && cy < 0; y--) for (let x = Math.floor(mx - 3); x <= mx + 3; x++) { const i = (y * CW + x) * 4; if (Math.abs(d[i] - base[i]) + Math.abs(d[i + 1] - base[i + 1]) + Math.abs(d[i + 2] - base[i + 2]) > 60) { cy = y; break; } }
      res[nm] = res[nm] || {}; res[nm][id] = { n, cx: Math.round(mx * 10) / 10, cy, gy: Math.round(sy / Math.max(1, n) * 10) / 10, box: [x0, y0, x1, y1] };
    } }
  if (o.label) { sc.save(); sc.font = '600 18px sans-serif'; sc.fillStyle = '#ffd27a'; sc.fillText(o.label, 8, 22); sc.restore(); }
  // the GIF frames: a walk then a jump and landing, five pieces side by side
  const gif = []; if (o.gif) { const G = o.gifIds, gc = document.createElement('canvas'); gc.width = 150 * G.length; gc.height = 210; const g = gc.getContext('2d');
    for (let i = 0; i < 36; i++) { const t = i / 12, ph = i < 20 ? 0 : (i - 20) / 16, z = ph > 0 && ph < 0.75 ? Math.sin(ph / 0.75 * Math.PI) * 40 : 0, land = ph >= 0.75 ? Math.sin((ph - 0.75) / 0.25 * Math.PI) : 0;
      const fr = i < 20 ? { moving: true, walk: i / 20 * Math.PI * 4, rot: 0 } : { z, sx: 1 + land * 0.15 - (z > 0 ? 0.05 : 0), sy: 1 - land * 0.15 + (z > 0 ? 0.06 : 0) };
      g.fillStyle = '#2f5560'; g.fillRect(0, 0, gc.width, gc.height);
      for (const [k, id] of G.entries()) { draw(id, fr, t); g.drawImage(cv, 0, 0, CW, CH, k * 150, 0, 150, 206); const D = H.BY_ID[id]; g.font = '600 10px sans-serif'; g.fillStyle = '#fff'; g.fillText((D.code || D.id) + ' ' + D.name.slice(0, 16), k * 150 + 4, 12); }
      g.fillStyle = '#ffd27a'; g.fillText(o.label, 4, 204); await wait(); gif.push(gc.toDataURL('image/png')); } }
  res.geo = { X0: CW / 2, Yb: CH - 24, h, unit: h / 1.02 };
  return { res, sheet: sheet.toDataURL('image/png'), gif };
})`;
(async () => {
  const fails = [], check = (ok, what, extra) => { console.log((ok ? 'ok   ' : 'FAIL ') + what + (extra !== undefined ? ' ' + JSON.stringify(extra) : '')); if (!ok) fails.push(what); };
  const { browser, page, errors } = await L.launch({ dpr: 1 });
  const seeds = await page.evaluate(L.PETS_FN); await page.evaluate(`${L.HOUSE_FN}(${JSON.stringify(seeds)})`);
  const pet = process.env.PET || 'Fern', gifIds = ['W01', 'C02', 'hg_holly_nightcap', 'hg_acorn_beret', 'hg_kraken_crown'];
  for (const gl of [true, false]) {
    const tag = gl ? 'gpu' : '2d', R = await page.evaluate(`${FN}(${JSON.stringify({ ids: IDS, frames: FRAMES, pet, gl, gif: process.env.GIF !== '0', gifIds, settle: gl ? 5 : 1, label: (gl ? 'GPU' : '2D') + ' · ' + pet })})`);
    await L.saveData(R.sheet, path.join(OUT, `follow-${tag}.png`));
    if (R.gif.length) { const dir = path.join(OUT, 'gif-' + tag); fs.mkdirSync(dir, { recursive: true }); for (const [i, u] of R.gif.entries()) await L.saveData(u, path.join(dir, String(i).padStart(2, '0') + '.png'));
      try { execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-framerate', '10', '-i', path.join(dir, '%02d.png'), '-vf', 'split[a][b];[a]palettegen[p];[b][p]paletteuse', path.join(OUT, `walk-jump-${tag}.gif`)]); } catch (e) { console.log('gif:', String(e).slice(0, 120)); } }
    // where the whole-pet transform (drawPetFull / drawPetSprite: the walk's bob, the jump's height, the squash about the feet,
    // the lean about the middle, the slide) takes a point of the resting frame; every frame but the turns is that transform
    const res = R.res, rest = res.rest, G = res.geo, fx = Object.fromEntries(FRAMES);
    const T = (fr, x, y) => { const px = (x - G.X0) * (fr.sx || 1), py = (y - G.Yb) * (fr.sy || 1), c0 = -G.h * 0.5, a = fr.rot || 0, ca = Math.cos(a), sa = Math.sin(a);
      const qx = ca * px - sa * (py - c0), qy = sa * px + ca * (py - c0) + c0, bob = fr.moving ? Math.abs(Math.sin(fr.walk || 0)) * G.unit * 0.06 : 0;
      return [G.X0 + (fr.dx || 0) + qx, G.Yb - (fr.z || 0) - bob + qy]; };
    let seen = true; const err = {}, abs = {}, mv = {};
    for (const [nm, fr] of FRAMES) { if (fr.yaw != null) continue; for (const id of IDS) { const a = res[nm][id]; if (!(a.n > 150)) { seen = false; continue; }
      // (less the original crown's own residual in the same frame: on the GPU a walking pet also turns a little the way it walks,
      // its own eased yaw, which slides every piece round the head alike)
      const [ex, ey] = T(fr, rest[id].cx, rest[id].gy), C = res[nm].C02, [cx, cy] = T(fr, rest.C02.cx, rest.C02.gy);
      const e = Math.hypot((a.cx - ex) - (C.cx - cx), (a.gy - ey) - (C.gy - cy)), e0 = Math.hypot(a.cx - ex, a.gy - ey);
      if (!err[id] || e > err[id][0]) err[id] = [+e.toFixed(2), nm]; if (!abs[id] || e0 > abs[id][0]) abs[id] = [+e0.toFixed(2), nm];
      mv[nm] = Math.max(mv[nm] || 0, Math.hypot(a.cx - rest[id].cx, a.gy - rest[id].gy)); } }
    check(seen, `${tag}: every piece drawn in every frame (${IDS.length} pieces x ${FRAMES.length} frames)`);
    console.log(`${tag} worst distance of each piece's centre from where the whole-pet transform takes its resting centre (px):`, JSON.stringify(abs));
    console.log(`${tag} the same, less the original crown C02's in that frame (px):`, JSON.stringify(err));
    console.log(`${tag} how far the frames move the pieces (px):`, JSON.stringify(Object.fromEntries(Object.entries(mv).map(([k, v]) => [k, +v.toFixed(1)]))));
    const H = self => IDS.filter(id => self(id)), rigid = id => !/^hg_(holly|kitsune|jesters|acorn|clockmakers)/.test(id) && !/^W/.test(id);
    const wr = Math.max(...H(rigid).map(id => err[id][0])), ws = Math.max(...H(id => !rigid(id)).map(id => err[id][0]));
    check(wr <= 2 && ws <= 3 && Math.max(...Object.values(mv)) > 50, `${tag}: every piece rides the head through walk, jump, landing, dodge and hit as the original crown does (rigid within ${wr} px of it, swaying ones within ${ws} px: their few degrees)`);
    // the turn: each piece slides round the head and narrows as the originals do (its width over its rest width, as the crown's)
    const nar = (nm, id) => (res[nm][id].box[2] - res[nm][id].box[0]) / (rest[id].box[2] - rest[id].box[0]);
    const tw = IDS.map(id => [id, +nar('turn', id).toFixed(3), +(res.turn[id].cx - rest[id].cx).toFixed(1)]); console.log(`${tag} turn (width ratio, slide px):`, JSON.stringify(tw));
    check(tw.every(([id, r, s]) => r < 1.0 && r > 0.8 && s > 4), `${tag}: on a turn every piece narrows and slides round with the face`);
  }
  check(!errors.length, 'no page errors', errors.slice(0, 3));
  await browser.close();
  console.log('captures in ' + OUT);
  console.log(fails.length ? `FAIL headgear40-motion-follow (${fails.length})` : 'PASS headgear40-motion-follow');
  process.exit(fails.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
