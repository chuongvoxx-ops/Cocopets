// v610 AB: a GIF of combos in a real Tower fight (GPU pet renderer on SwiftShader): Chibi with a Broadsword (the hands taking turns,
// the 4th swing the finisher: both hands up, the charge-up hop, the two-handed thrust), lone shots and continuous fire on both sides,
// then a switch to Fern (wearing a wraparound outfit, no weapon: every 4th normal of a chain the finisher). The game is stepped at
// 1/60 s and every 2nd step captured round the pet. Writes shots/atkanim2-fight.gif (+ shots/atkanim2-fight-NN.png every 10th frame).
// usage: node tests/_atkanim2-gif.js   (env GL=0: the 2D rig instead)
const L = require('./_atkanim-lib.js');
const fs = require('fs'), { execFileSync } = require('child_process');
(async () => {
  const gl = process.env.GL !== '0';
  const { browser, page, errors } = await L.launchSeeded({ html: 'test.html', gl });
  if (!gl) await page.evaluate(() => { window.__noPetGL = 1; window.__forcePetGL = 0; });
  const seeds = await page.evaluate(L.PETS_FN), shapes = await page.evaluate(L.SHAPES_FN);
  await page.evaluate(`${L.HOUSE2_FN}(${JSON.stringify({ seeds, shapes, party: ['Chibi', 'Fern', 'Blob'] })})`);
  await page.evaluate(async () => { const P = window.__pp, st = P.st, A = P.acc, AR = self.ARMOUR; st.arms = [];
    A.accBank([Object.assign(A.rollAccessory(30, { t: 'armour', r: 4 }), { d: 'armour_amora' })]); const fern = st.others.find(p => p.name === 'Fern'); AR.equip(fern, st.arms[0].u);
    await new Promise(r => self.ARMOUR30.ATLAS.onReady(AR.BY_ID.armour_amora.fam, r));
    const W = window.WEAPONS, chibi = st.others.find(p => p.name === 'Chibi'), w = W.newW(W.BY_ID.BS01, 'test'); W.bank([w]); W.equip(chibi, w.u); });
  await page.evaluate(`${L.FIGHT_FN}({ draw: true })`);
  const dir = `${L.ROOT}/shots/atkanim2-gif-tmp`; fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir, { recursive: true });
  const frames = await page.evaluate(async () => { const F = window.__F, { D, G, P, cv } = F, me = D.me, out = [];
    const ms = D.mons.filter(m => !m.dead && !m.boss).sort((a, b) => Math.hypot(a.x - me.x, a.y - me.y) - Math.hypot(b.x - me.x, b.y - me.y)).slice(0, 3);
    const spots = [[2.6, -0.7], [-2.6, 0.4], [2.2, 1.1]]; ms.forEach((m, i) => { m.x = me.x + spots[i][0]; m.y = me.y + spots[i][1]; m.hp = (m.ST ? m.ST.hp : 1e4) * 30; });
    D.mons.forEach(m => { if (!ms.includes(m) && !m.boss) { m.x = me.x + 40; m.y = me.y + 40; } });
    const hold = () => { ms.forEach(m => { m.stun = 999; }); if (D.banners) D.banners.length = 0; };   // (and no banners over the pet)
    for (let i = 0; i < 60; i++) { hold(); F.step(1, true); await new Promise(r => setTimeout(r, 30)); }   // (the attack face made on the GPU meanwhile)
    const dpr = P.arc.dpr, W = Math.round(220 * dpr), H = Math.round(190 * dpr), oc = document.createElement('canvas'); oc.width = 330; oc.height = 285; const oc2 = oc.getContext('2d');
    const grab = () => { const X = (cv.width - W) / 2, Y = cv.height / 2 - H * 0.28; oc2.clearRect(0, 0, 330, 285); oc2.drawImage(cv, X, Y, W, H, 0, 0, 330, 285); out.push(oc.toDataURL('image/png')); };
    // (one target in reach at a time, so the aim (the nearest monster) is the one the script means; the others wait far off)
    const target = k => { ms.forEach((m, j) => { if (j === k % ms.length) { m.x = me.x + spots[j][0]; m.y = me.y + spots[j][1]; } else { m.x = me.x + 30 + j; m.y = me.y + 30; } }); return ms[k % ms.length]; };
    // a script: lone shots right, left, right-low; continuous fire right; switch; Chibi lone shots and continuous
    const plan = []; const lone = (k, n) => { for (let j = 0; j < n; j++) plan.push(['fire', k], ...Array(24).fill(['wait'])); };
    const burst = (k, n) => { for (let j = 0; j < n; j++) plan.push(['auto', k]); plan.push(...Array(30).fill(['wait'])); };
    lone(0, 2); lone(1, 2); burst(0, 110); burst(1, 90); plan.push(['switch'], ...Array(50).fill(['wait'])); lone(1, 1); burst(0, 110); burst(1, 70);
    for (let i = 0; i < plan.length; i++) { const [a, k] = plan[i]; hold();
      if (a === 'fire' || (a === 'auto' && D.g.normalT <= 0)) { target(k); G.key('tap', true); }
      if (a === 'switch') { D.g.swapCd = 0; D.switchTo(1); }
      F.step(1, true); if (i % 2 === 0) { grab(); await new Promise(r => setTimeout(r, 0)); } }
    return out; });
  frames.forEach((u, i) => fs.writeFileSync(`${dir}/f${String(i).padStart(3, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')));
  frames.forEach((u, i) => { if (i % 10 === 0) fs.writeFileSync(`${L.ROOT}/shots/atkanim2-fight${gl ? '' : '-2d'}-${String(i / 10).padStart(2, '0')}.png`, Buffer.from(u.split(',')[1], 'base64')); });
  execFileSync('python3', ['-c', `import glob\nfrom PIL import Image\nfs=sorted(glob.glob('${dir}/f*.png'))\nims=[Image.open(f).convert('RGB').quantize(128) for f in fs]\nims[0].save('${L.ROOT}/shots/atkanim2-fight${gl ? '' : '-2d'}.gif',save_all=True,append_images=ims[1:],duration=33,loop=0)\nprint(len(ims))`], { stdio: 'inherit' });
  fs.rmSync(dir, { recursive: true, force: true });
  console.log('frames', frames.length, 'errors', JSON.stringify(errors.slice(0, 3)));
  await browser.close();
})().catch(e => { console.error(e); process.exit(2); });
