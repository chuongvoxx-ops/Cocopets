// v608 AA: shared helpers for the normal-attack pose tests (tests/_atkanim*.js).
const L = require('./_armour30-lib.js');
const fs = require('fs');
/* five pet shapes found by seed: a round chibi with arms (no wings, not Legendary), a winged pet with arms, an armless pet
   (with wings if one is found, else plain), a Legendary (white dragon), and the green angel Legendary (worn with armour and
   headgear by the strips) */
const SHAPES_FN = `(() => {
  const P = window.__pp, want = { chibi: null, winged: null, armless: null, armlessW: null };
  for (let sd = 1; sd < 30000 && (!want.chibi || !want.winged || !want.armless || !want.armlessW); sd++) for (const n of [3, 5]) {
    const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(3, R), line = P.evolveLine(g.form, n, R), f = line[n - 1], X = f.x || {};
    if (X.leg || !f) continue; const arms = f.arms && f.arms.t !== 'none', wings = !!(X.wings && X.wings.t);
    if (!want.chibi && n === 3 && arms && !wings && f.arms.t === 'paw') want.chibi = [sd, n];
    else if (!want.winged && n === 5 && arms && wings && f.arms.t === 'mitten') want.winged = [sd, n];
    else if (!want.armless && n === 3 && !arms && !wings) want.armless = [sd, n];
    else if (!want.armlessW && n === 5 && !arms && wings) want.armlessW = [sd, n];
  }
  return want; })()`;
/* a household: the white Legendary leads, Fern (green angel), and the shapes */
const HOUSE2_FN = `(async (o) => {
  const P = window.__pp; P.quickStart('Bot'); const st = P.st; st.lv10Eggs = 1; st.lv10Owed = 0; st.welcome = 0; st.freeTen = 0;
  const mk = (sd, n, stars) => { const R = P.mulberry32(sd * 7919 + 13), g = P.summonGenome(stars || 6, R), line = P.evolveLine(g.form, n || 7, R); return { g, line }; };
  const W = mk(o.seeds.white); st.forms = W.line; st.stage = 7; st.rarity = P.rarityOf(W.line[0]); st.name = 'Snow'; st.dna = W.g.dna; st.dlv = 30;
  const add = (sd, name, n, stars) => { const X = mk(sd, n, stars); const p = P.newPetFields(name, X.g); p.forms = X.line; p.stage = n || 7; p.rarity = P.rarityOf(X.line[0]); p.dlv = 30; st.others.push(p); return p; };
  add(o.seeds.green, 'Fern');
  for (const [k, nm] of [['chibi', 'Chibi'], ['winged', 'Wingy'], ['armless', 'Blob'], ['armlessW', 'Flit']]) if (o.shapes[k]) add(o.shapes[k][0], nm, o.shapes[k][1], 3);
  st.party = (o.party || ['Fern', 'Chibi']).map(n => st.others.find(p => p.name === n)).filter(Boolean).map(p => p.uid);
  await new Promise(res => setTimeout(res, 900)); const gw = document.getElementById('giftWrap'); if (gw) gw.hidden = true;
  return { pets: [st, ...st.others].map(p => p.name) };
})`;
/* the attack timeline of one pet drawn as a strip: o { names, times (s from the shot), iv, gl, h, flips: [false, true], aim: [ax, ay], arm, hg }
   each cell: the pet at that moment of the pose (ATK_POSE stepped from rest to the shot and on), on the GPU or the 2D rig */
const STRIP_FN = `(async (o) => {
  const P = window.__pp, st = P.st, pets = [st, ...st.others], A = window.ATK_POSE, AR = self.ARMOUR, A30 = self.ARMOUR30;
  window.__forcePetGL = o.gl === false ? 0 : 1; if (o.gl === false) window.__noPetGL = 1; else delete window.__noPetGL;
  const names = o.names, times = o.times, h = o.h || 120, cw = o.cw || h * 1.5, chh = o.chh || h * 1.6, flips = o.flips || [false, true], dpr = 2;
  if (o.hg) await new Promise(r => self.HEADGEAR.ATLAS.onReady(r));
  if (o.arm) { const D = AR.BY_ID[o.arm]; if (D && D.wrap) await new Promise(r => A30.ATLAS.onReady(D.fam, r)); }
  const S = {}; for (const nm of names) { const p = pets.find(q => q.name === nm), f = P.formOf(p); const sp = await P.loadSprites(f); sp.rig = await P.loadRig(f); S[nm] = { sp, f }; }
  const rows = names.length * flips.length, cv = document.createElement('canvas'); cv.width = cw * times.length * dpr; cv.height = chh * rows * dpr; const c = cv.getContext('2d');
  const recs = names.map(() => flips.map(() => A.rec())), info = [];
  const draw = (record) => { c.setTransform(1, 0, 0, 1, 0, 0); c.fillStyle = o.bg || '#2f4a58'; c.fillRect(0, 0, cv.width, cv.height);
    names.forEach((nm, ni) => flips.forEach((fl, fi) => times.forEach((tt, ti) => { const X = S[nm], R = recs[ni][fi], T0 = 10; A.reset(R); R.seen = R.n;
      const fx = fl ? -1 : 1, ax = (o.aim ? o.aim[0] : 1) * fx, ay = o.aim ? o.aim[1] : 0;
      // (rest, then the shot at T0, stepped on to T0 + tt in small steps: the clock the game would give it)
      A.step(R, T0 - 0.5, fx, 0, 0, false, !!o.rm); if (tt >= 0) { A.fire(R, T0, o.iv || 0.3, ax, ay, null, X.f); for (let u = 0; u <= tt + 1e-9; u += 1 / 60) A.step(R, T0 + Math.min(u, tt), fx, 0, 0, false, !!o.rm); } else A.step(R, T0 + tt, fx, 0, 0, false, !!o.rm);
      const row = ni * flips.length + fi, face = R.face ? 'attack' : 'normal';
      c.setTransform(dpr, 0, 0, dpr, 0, 0);
      P.drawPetFull(c, (ti + 0.5) * cw, (row + 0.86) * chh, h, { sprites: X.sp, form: X.f, t: 1.2, rig: true, circle: false, shadow: true, lights: false, flip: fl, rot: R.lean, face,
        arm: o.arm ? AR.BY_ID[o.arm] : undefined, hg: o.hg ? self.HEADGEAR.BY_ID[o.hg] : undefined,
        pose: { walk: 0, moving: false, t: 1.2, cast: 0, wingPh: 0.6, wingAmp: 8 + R.wingAmp, wingFl: R.wingFl, atkW: R.wPose, atkL: R.armL, atkR: R.armR, faceWarm: 'attack' } });
      if (o.dot) { const Q = A.paw({ x: 0, y: 0 }, X.sp.rig, X.f, R.aimDeg, R.side), k = h / X.sp.bodyTop; c.fillStyle = '#FF2D55'; c.beginPath(); c.arc((ti + 0.5) * cw + fx * Q.x * k * (R.w > 0.5 ? 1 : 0) , (row + 0.86) * chh + Q.y * k, 2.5, 0, 6.3); if (R.w > 0.5) c.fill(); }
      c.fillStyle = 'rgba(255,255,255,.75)'; c.font = '10px sans-serif'; c.fillText((tt < 0 ? 'rest' : '+' + Math.round(tt * 1000) + 'ms') + (ti === 0 ? '  ' + nm + (fl ? ' (L)' : ' (R)') : ''), ti * cw + 4, row * chh + 12);
      if (record) info.push({ nm, fl, tt, armL: +R.armL.toFixed(1), armR: +R.armR.toFixed(1), w: +R.wPose.toFixed(3), lean: +R.lean.toFixed(3), face, side: R.side });
    }))); };
  for (let i = 0; i < (o.frames || 30); i++) { draw(false); await new Promise(r => requestAnimationFrame(r)); if (o.wait) await new Promise(r => setTimeout(r, o.wait)); }
  draw(true);
  return { url: cv.toDataURL('image/png'), info };
})`;
function save(url, file) { fs.writeFileSync(file, Buffer.from(url.split(',')[1], 'base64')); }
module.exports = { ...L, SHAPES_FN, HOUSE2_FN, STRIP_FN, save };
