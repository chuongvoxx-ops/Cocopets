// Shared helpers for the Headgears II tests (v603 HG2). The family textures at assets/headgear/ beside test.html.
const L = require('./_armour30-lib.js');
/* draws named pets, each cell its own headgear (and optionally an outfit), side by side into one canvas, on the GPU unless gl is
   false; returns a PNG data URL. o: { names, ids (headgear ids or null), arm (an outfit id for every cell), h, cellW, cellH, cols,
   bg (a colour, or an array of colours per row), t, pose, frames, label } */
const HGRID_FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], H = self.HEADGEAR, AR = self.ARMOUR, A30 = self.ARMOUR30;
  const ids = o.ids, names = o.names, h = o.h || 150, cellW = o.cellW || h * 1.3, cellH = o.cellH || h * 1.6, cols = o.cols || ids.length, perRow = Math.ceil(ids.length / cols);
  for (const id of ids) { const D = id && H.BY_ID[id]; if (D) await new Promise(r => D.tex ? H.ATLAS40.onReady(D.tex, r) : H.ATLAS.onReady(r)); }
  const AD = o.arm ? AR.BY_ID[o.arm] : null; if (AD && AD.wrap) await new Promise(r => A30.ATLAS.onReady(AD.fam, r));
  const rows = names.length * perRow, cv = document.createElement('canvas'), dpr = 2; cv.width = cellW * cols * dpr; cv.height = cellH * rows * dpr;
  const c = cv.getContext('2d');
  window.__forcePetGL = o.gl === false ? 0 : 1; if (o.gl === false) window.__noPetGL = 1; else delete window.__noPetGL;
  const S = {}; for (const nm of names) { const p = pets.find(q => q.name === nm), f = P.formOf(p); const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); S[nm] = { sp, f }; }
  const bgOf = r => Array.isArray(o.bg) ? o.bg[r % o.bg.length] : (o.bg || '#2f5560');
  const draw = () => { c.setTransform(1, 0, 0, 1, 0, 0); for (let r = 0; r < rows; r++) { c.fillStyle = bgOf(r); c.fillRect(0, r * cellH * dpr, cv.width, cellH * dpr); }
    names.forEach((nm, ri) => ids.forEach((id, ci) => { const X = S[nm], col = ci % cols, row = ri * perRow + Math.floor(ci / cols);
      c.setTransform(dpr, 0, 0, dpr, 0, 0); try { P.drawPetFull(c, (col + 0.5) * cellW, (row + (o.fy || 0.95)) * cellH, h, { sprites: X.sp, form: X.f, t: o.t || 0.5, rig: true, circle: false, shadow: false, lights: false, arm: AD || null, hg: id ? H.BY_ID[id] : null, pose: o.pose || undefined, face: 'normal' }); } catch (e) { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = 'red'; c.fillText(String(e).slice(0, 40), col * cellW * dpr + 4, row * cellH * dpr + 14); }
      if (o.label !== false && id) { c.setTransform(dpr, 0, 0, dpr, 0, 0); c.font = '600 9px sans-serif'; c.fillStyle = 'rgba(255,255,255,.85)'; c.strokeStyle = 'rgba(0,0,0,.6)'; c.lineWidth = 2.5; const tx = (H.BY_ID[id].code || id) + ' ' + H.BY_ID[id].name; c.strokeText(tx, col * cellW + 4, row * cellH + 11); c.fillText(tx, col * cellW + 4, row * cellH + 11); } })); };
  for (let i = 0; i < (o.frames || 24); i++) { draw(); await new Promise(r => requestAnimationFrame(r)); }
  draw();
  return cv.toDataURL('image/png');
})`;
module.exports = { ...L, HGRID_FN };
