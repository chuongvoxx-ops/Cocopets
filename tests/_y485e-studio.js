// v485 YE: a studio sheet of the three elemental dungeons' far views (2D vista, no GPU) and their props / floors, per land.
// env: HTML, OUT (png path)
const { open } = require('./_xe-lib');
(async () => {
  const T = await open({ dpr: 1, fast: true, gpu: false, w: 1500, h: 1000 });
  const url = await T.M(async () => {
    const S = window.CATH_SKY, P = window.CATH_PROPS, cv = document.createElement('canvas'); cv.width = 1500; cv.height = 1000; const c = cv.getContext('2d'); c.fillStyle = '#000'; c.fillRect(0, 0, 1500, 1000);
    const lands = ['cathlight', 'cathdark', 'cathstorm'], LL = { cathlight: 'lit', cathdark: 'drk', cathstorm: 'stm' };
    lands.forEach((land, i) => { const x0 = i * 500; c.save(); c.beginPath(); c.rect(x0, 0, 490, 560); c.clip(); c.translate(x0, 0);
      const Tz = 34, V = { W: 490, H: 560, T: Tz, sx: x => (x - 23) * Tz + 245, sy: y => (y - 16) * Tz + 280, t: 3, land, top: 4, bot: 30, ax: 23, ay: 16, k: 1, stage: 3, ent: null };
      try { S.vista(c, V, {}); } catch (e) { c.fillStyle = '#F00'; c.fillText(String(e), 10, 20); } c.restore();
      // the floor texture (6 x 6 tiles) and the props, painted in the land's light
      const tf = P.tex('floor:' + LL[land], 40); if (tf) c.drawImage(tf.cv, x0, 570, 200, 200);
      for (const n of ['bank', 'cliff', 'bridge']) { const t2 = P.tex(n + ':' + LL[land], 40); if (t2) c.drawImage(t2.cv, 0, 0, Math.min(t2.cv.width, 120), t2.cv.height, x0 + 205, 570 + ['bank', 'cliff', 'bridge'].indexOf(n) * 62, 120 * 0.9, t2.cv.height * 0.9); }
      let px = x0 + 340, py = 600; const kinds = P.RIM_OF[land].concat(P.PROPS_OF[land]).filter((k, j, a) => a.indexOf(k) === j);
      let col = 0; for (const k of kinds) { const s = P.sprite(k, 0, 26, LL[land]); if (!s) continue; const X = x0 + 20 + (col % 6) * 80, Y = 860 + Math.floor(col / 6) * 130; c.drawImage(s.cv, X + 30 - s.ax, Y - s.ay); col++; } void px; void py; });
    return cv.toDataURL('image/png'); });
  require('fs').writeFileSync(process.env.OUT || '/home/claude/work/ye/studio.png', Buffer.from(url.split(',')[1], 'base64'));
  console.log('errors', T.errors.length, JSON.stringify(T.errors.slice(0, 5))); await T.browser.close();
})().catch(e => { console.error('FAIL', e); process.exit(1); });
